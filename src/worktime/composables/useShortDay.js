import { computed } from 'vue'
import { 모듈상태 } from '../../shared/composables/moduleState'
import { 월별상태 } from '../../shared/composables/monthScoped'
import { 날짜키, 앞으로근무일목록, 재택가능일여부 } from '../utils/workDays'
import { 단축근무계산 } from '../utils/shortDay'
import { useToday } from './useToday'
import { useMonth } from './useMonth'

// 단축근무: 회사가 정한 날에 12~18시를 5시간으로 인정해 준다. 출근했으면 오전에 일한 시간도 더한다.
// 재택·연차와 달리 아직 누적에 없는 시간이므로 앱이 반영분에 더하고, 내일 이후 날은 출근 남은일에서 하루를 뺀다.
// 날짜로 들고 있어, 그날이 지나면 (누적 근무시간에 들어갔을 것이므로) 저절로 계산에서 빠진다.
const 상태 = 모듈상태(import.meta.hot, () => {
  const { 오늘 } = useToday()
  const { 월키, 선택연도, 선택월, 유효입사일 } = useMonth()

  const 단축여부 = 월별상태(월키, false)
  /** @type {import('vue').Ref<Array<{ 날짜: string, 미출근: boolean, 출근시각: string, 퇴근시각: string }>>} */
  const 단축목록 = 월별상태(월키, () => [])

  const 오늘키 = computed(() => 날짜키(오늘.value))
  /** 고를 수 있는 날: 선택한 달의 오늘 이후(오늘 포함) 근무일. 지난 달이면 비어 있다 */
  const 단축가능날짜 = computed(() =>
    앞으로근무일목록(선택연도.value, 선택월.value, 유효입사일.value, 오늘.value).map(날짜키),
  )
  const 남은선택날짜 = computed(() => {
    const 고른날 = new Set(단축목록.value.map((항목) => 항목.날짜))
    return 단축가능날짜.value.filter((날짜) => !고른날.has(날짜))
  })

  const 단축항목 = computed(() =>
    단축목록.value.map((항목) => {
      const 오늘 = 항목.날짜 === 오늘키.value
      return {
        ...항목,
        // 퇴근 시각은 당일에만 입력받는다. 날짜를 옮긴 뒤 남은 값이 보이지 않게 더해지지 않도록 뺀다
        ...단축근무계산({ ...항목, 퇴근시각: 오늘 ? 항목.퇴근시각 : undefined }),
        오늘,
        적용: 단축가능날짜.value.includes(항목.날짜),
      }
    }),
  )
  const 적용항목 = computed(() => (단축여부.value ? 단축항목.value.filter((항목) => 항목.적용) : []))

  /** 오늘이 단축근무일이면 그 항목, 아니면 null. '오늘 예상 근무시간' 대신 쓴다 */
  const 오늘단축 = computed(() => 적용항목.value.find((항목) => 항목.날짜 === 오늘키.value) ?? null)
  const 예정항목 = computed(() => 적용항목.value.filter((항목) => 항목.날짜 !== 오늘키.value))
  const 단축예정일수 = computed(() => 예정항목.value.length)
  const 단축예정분 = computed(() => 예정항목.value.reduce((합, 항목) => 합 + 항목.반영분, 0))
  /** 재택 요일과 겹친 예정일 수. 같은 날을 재택과 단축으로 두 번 빼지 않도록 재택 쪽에서 제외한다 */
  const 단축재택겹침 = computed(() =>
    예정항목.value.filter(({ 날짜 }) => {
      const [연도, 월, 일] = 날짜.split('-').map(Number)
      return 재택가능일여부(new Date(연도, 월 - 1, 일))
    }).length,
  )

  function 단축추가() {
    const 날짜 = 남은선택날짜.value[0]
    if (!날짜) return
    단축목록.value = [...단축목록.value, { 날짜, 미출근: false, 출근시각: '09:00', 퇴근시각: '18:00' }]
  }
  function 단축수정(순번, 변경) {
    단축목록.value = 단축목록.value.map((항목, i) => (i === 순번 ? { ...항목, ...변경 } : 항목))
  }
  function 단축삭제(순번) {
    단축목록.value = 단축목록.value.filter((_, i) => i !== 순번)
  }

  return {
    단축여부, 단축항목, 단축가능날짜, 남은선택날짜,
    오늘단축, 예정항목, 단축예정일수, 단축예정분, 단축재택겹침,
    단축추가, 단축수정, 단축삭제,
  }
})

export function useShortDay() {
  return 상태
}

// 이 모듈을 고치면 Vite 가 통째로 다시 불러오게 한다. 모듈상태가 등록한 정리 함수(타이머·리스너)가 그때 실행된다
if (import.meta.hot) import.meta.hot.accept(() => import.meta.hot.invalidate())
