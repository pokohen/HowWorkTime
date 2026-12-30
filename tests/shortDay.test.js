// @vitest-environment happy-dom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { 단축근무계산 } from '../src/worktime/utils/shortDay'

describe('단축근무계산', () => {
  const 반영 = (출근시각, 퇴근시각) => 단축근무계산({ 미출근: false, 출근시각, 퇴근시각 }).반영분
  it('출근하면 12시 전 근무 + 5시간 (공지: 8시 9h, 9시 8h, 10시 7h)', () => {
    expect([반영('08:00'), 반영('09:00'), 반영('10:00'), 반영('09:47')]).toEqual([540, 480, 420, 433])
  })
  it('12~18시에는 언제 퇴근해도 같고, 18시를 넘기면 그만큼 더한다', () => {
    for (const 퇴근 of ['12:00', '14:00', '18:00']) expect(반영('09:00', 퇴근)).toBe(480)
    expect(반영('09:00', '19:30')).toBe(570)
    expect(반영('09:00', '00:30')).toBe(870)
  })
  it('미출근이거나 출근 시각이 비어 있으면 5시간만', () => {
    expect(단축근무계산({ 미출근: true, 출근시각: '09:00', 퇴근시각: '20:00' }).반영분).toBe(300)
    expect(반영('')).toBe(300)
  })
})

describe('useShortDay → 결과', () => {
  let 월, 입력, 단축, 재택, 결과, 오늘
  beforeEach(async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 5, 15, 10)) // 2026-06-15 (월)
    vi.resetModules()
    const 불러오기 = (이름) => import(`../src/worktime/composables/${이름}.js`).then((m) => m[이름]())
    오늘 = (await 불러오기('useToday')).오늘
    월 = await 불러오기('useMonth')
    입력 = await 불러오기('useWorkInput')
    단축 = await 불러오기('useShortDay')
    재택 = await 불러오기('useRemoteWork')
    결과 = await 불러오기('useWorkResult')
    입력.입력근무시간.value = '80:00'
    단축.단축여부.value = true
  })
  afterEach(() => vi.useRealTimers())
  const 추가 = (항목) => {
    단축.단축추가()
    단축.단축수정(단축.단축항목.value.length - 1, 항목)
  }

  it('앞으로의 단축근무일은 인정 시간을 더하고 출근일을 하루 빼 8시 +1h, 9시 0, 10시 −1h', () => {
    const { 반영분, 출근남은일, 마일리지분 } = 결과
    const 전 = [반영분.value, 출근남은일.value, 마일리지분.value]
    추가({ 날짜: '2026-06-16' })
    for (const [출근시각, 인정] of [['08:00', 540], ['09:00', 480], ['10:00', 420]]) {
      단축.단축수정(0, { 출근시각 })
      expect([반영분.value, 출근남은일.value, 마일리지분.value]).toEqual([전[0] + 인정, 전[1] - 1, 전[2] + 인정 - 480])
    }
  })
  it('반차를 쓰고 미출근이면 누적에 넣은 4시간과 합쳐 +1h', () => {
    const 전 = 결과.마일리지분.value
    입력.입력근무시간.value = '84:00' // 반차 4시간 포함
    추가({ 날짜: '2026-06-16', 미출근: true })
    expect(결과.마일리지분.value - 전).toBe(60)
  })
  it('반반차 2시간이 누적에 들어 있던 날을 단축근무로 바꾸면 5 + 2 = 7시간이라 마일리지가 1시간 준다', async () => {
    const { useLeave } = await import('../src/worktime/composables/useLeave.js')
    const 연차 = useLeave()
    입력.입력근무시간.value = '82:00' // 반반차 2시간 포함
    연차.연차여부.value = true
    연차.연차증감('반반차', 1)
    const 전 = 결과.마일리지분.value
    연차.연차여부.value = false // 단축근무일의 반반차는 연차 개수에 넣지 않는다
    추가({ 날짜: '2026-06-16', 미출근: true })
    expect(결과.마일리지분.value - 전).toBe(-60)
  })
  it('오늘이면 오늘 예상을 대신하고 출근일은 그대로, 날이 지나면 빠진다', () => {
    const 출근전 = 결과.출근남은일.value
    추가({ 날짜: '2026-06-15', 미출근: true })
    expect(결과.오늘반영분.value).toBe(300)
    expect(결과.출근남은일.value).toBe(출근전)
    오늘.value = new Date(2026, 5, 16, 10)
    expect(단축.오늘단축.value).toBeNull()
    expect(단축.단축예정분.value).toBe(0)
    expect(단축.단축항목.value[0].적용).toBe(false)
  })
  it('퇴근 시각은 당일에만 쓰고, 날짜를 옮기면 남은 값은 무시한다', () => {
    추가({ 날짜: '2026-06-15', 퇴근시각: '19:30' })
    expect(결과.오늘반영분.value).toBe(570)
    단축.단축수정(0, { 날짜: '2026-06-16' })
    expect(단축.단축예정분.value).toBe(480)
  })
  it('재택 금요일과 겹쳐도 하루만 뺀다', () => {
    재택.재택근무여부.value = true
    const 전 = 결과.출근남은일.value
    추가({ 날짜: '2026-06-19' })
    expect(결과.출근남은일.value).toBe(전)
  })
  it('같은 날은 다시 고를 수 없고, 끄거나 다른 달을 보면 반영되지 않는다', () => {
    추가({ 날짜: '2026-06-16' })
    expect(단축.남은선택날짜.value).not.toContain('2026-06-16')
    단축.단축여부.value = false
    expect(단축.단축예정분.value).toBe(0)
    단축.단축여부.value = true
    월.선택월.value = 5
    expect(단축.단축가능날짜.value).toEqual([])
    expect(단축.단축예정분.value).toBe(0)
  })
})
