// @vitest-environment happy-dom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { 단축근무계산 } from '../src/worktime/utils/shortDay'

describe('단축근무계산', () => {
  it('반차가 없으면 18시까지 근무한 것으로 인정한다 (휴게 1시간 제외)', () => {
    expect(단축근무계산({ 출근시: 8, 반차: false }).반영분).toBe(540)
    expect(단축근무계산({ 출근시: 9, 반차: false }).반영분).toBe(480)
    expect(단축근무계산({ 출근시: 10, 반차: false }).반영분).toBe(420)
  })
  it('반차와 함께면 출근 시각과 무관하게 5시간을 더한다', () => {
    for (const 출근시 of [8, 9, 10]) expect(단축근무계산({ 출근시, 반차: true })).toMatchObject({ 반영분: 300 })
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
    for (const [출근시, 인정] of [[8, 540], [9, 480], [10, 420]]) {
      단축.단축수정(0, { 출근시 })
      expect([반영분.value, 출근남은일.value, 마일리지분.value]).toEqual([전[0] + 인정, 전[1] - 1, 전[2] + 인정 - 480])
    }
  })
  it('반차를 함께 쓰면 출근 시각과 무관하게 누적에 넣은 4시간과 합쳐 +1h', () => {
    const 전 = 결과.마일리지분.value
    입력.입력근무시간.value = '84:00' // 반차 4시간 포함
    추가({ 날짜: '2026-06-16', 출근시: 8, 반차: true })
    for (const 출근시 of [8, 9, 10]) {
      단축.단축수정(0, { 출근시 })
      expect(결과.마일리지분.value - 전).toBe(60)
    }
  })
  it('반반차 2시간이 누적에 들어 있던 날을 단축근무로 바꾸면 5 + 2 = 7시간이라 마일리지가 1시간 준다', async () => {
    const { useLeave } = await import('../src/worktime/composables/useLeave.js')
    const 연차 = useLeave()
    입력.입력근무시간.value = '82:00' // 반반차 2시간 포함
    연차.연차여부.value = true
    연차.연차증감('반반차', 1)
    const 전 = 결과.마일리지분.value
    연차.연차여부.value = false // 단축근무일의 반반차는 연차 개수에 넣지 않는다
    추가({ 날짜: '2026-06-16', 출근시: 10, 반차: true })
    expect(결과.마일리지분.value - 전).toBe(-60)
  })
  it('오늘이면 오늘 예상을 대신하고 출근일은 그대로, 날이 지나면 빠진다', () => {
    const 출근전 = 결과.출근남은일.value
    추가({ 날짜: '2026-06-15', 출근시: 9, 반차: true })
    expect(결과.오늘반영분.value).toBe(300)
    expect(결과.출근남은일.value).toBe(출근전)
    오늘.value = new Date(2026, 5, 16, 10)
    expect(단축.오늘단축.value).toBeNull()
    expect(단축.단축예정분.value).toBe(0)
    expect(단축.단축항목.value[0].적용).toBe(false)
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
