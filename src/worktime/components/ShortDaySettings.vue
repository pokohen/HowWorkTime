<script setup>
import { 단축인정분 } from '../../shared/constants'
import { 날짜요일표시, 시분변환 } from '../../shared/utils/timeFormat'
import { useShortDay } from '../composables/useShortDay'
import ToggleSection from '../../shared/components/ToggleSection.vue'
import CheckBox from '../../shared/components/CheckBox.vue'

const {
  단축여부, 단축항목, 단축가능날짜, 남은선택날짜, 단축추가, 단축수정, 단축삭제,
} = useShortDay()

const 출근선택지 = Object.entries(단축인정분).map(([시, 분]) => ({ 시: Number(시), 이름: `${시}시 출근 · ${분 / 60}시간 인정` }))
/** 이 줄에서 고를 수 있는 날짜: 아직 안 고른 날 + 지금 고른 날 */
const 날짜선택지 = (항목) => [...new Set([...남은선택날짜.value, 항목.날짜])].sort()
</script>

<template>
  <ToggleSection
    v-model="단축여부"
    제목="⏱️ 단축근무"
    :비활성="단축가능날짜.length === 0"
    비활성안내="이 달에 남은 근무일이 없습니다"
  >
    <div v-for="(항목, i) in 단축항목" :key="항목.날짜" class="short-row">
      <select
        :value="항목.날짜"
        class="select-field"
        aria-label="단축근무 날짜"
        @change="단축수정(i, { 날짜: $event.target.value })"
      >
        <option v-for="날짜 in 날짜선택지(항목)" :key="날짜" :value="날짜">{{ 날짜요일표시(날짜) }}</option>
      </select>
      <!-- 반차·반반차와 함께면 출근 시각과 무관하게 인정 시간이 같아 고를 필요가 없다 -->
      <select
        v-if="!항목.반차"
        :value="항목.출근시"
        class="select-field"
        :aria-label="`${날짜요일표시(항목.날짜)} 출근 시각`"
        @change="단축수정(i, { 출근시: Number($event.target.value) })"
      >
        <option v-for="선택 in 출근선택지" :key="선택.시" :value="선택.시">{{ 선택.이름 }}</option>
      </select>
      <CheckBox :model-value="항목.반차" :크기="16" @update:model-value="단축수정(i, { 반차: $event })">반차·반반차 사용</CheckBox>
      <span class="short-total">
        <template v-if="!항목.적용">지난 날 · 계산에서 제외</template>
        <template v-else-if="항목.반차"><strong>+{{ 시분변환(항목.반영분) }}</strong> 반영 (반차·반반차 시간은 이미 포함)</template>
        <template v-else>{{ 시분변환(항목.인정분) }} 근무 → <strong>+{{ 시분변환(항목.반영분) }}</strong> 반영</template>
      </span>
      <button
        type="button"
        class="short-remove"
        :aria-label="`${날짜요일표시(항목.날짜)} 단축근무 삭제`"
        @click="단축삭제(i)"
      >✕</button>
    </div>
    <button type="button" class="short-add" :disabled="남은선택날짜.length === 0" @click="단축추가">+ 단축근무일 추가</button>

    <template #힌트>
      <template v-if="단축가능날짜.length === 0">이 달에 남은 근무일이 없어 단축근무를 추가할 수 없습니다.</template>
      <template v-else-if="단축여부">
        인정 시간은 자동으로 더해지니 ‘현재까지 근무시간’에 <strong>미리 넣지 마세요</strong>.
        반차 4:00·반반차 2:00은 <strong>이미 ‘현재까지 근무시간’에 포함</strong>된 것으로 보고 더하지 않아요. 위 연차 / 반차 개수에도 넣지 않습니다.
      </template>
      <template v-else>단축근무일을 추가하면 인정 시간이 반영돼요 <span class="hint-extra">· 8시 5시간 · 9시 4시간 · 10시 3시간 · 반차·반반차 사용 시 5시간</span></template>
    </template>
  </ToggleSection>
</template>

<style scoped>
.short-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 10px;
  padding: 8px 10px;
  background: var(--surface-soft);
  border-radius: 10px;
}
.short-row :deep(.checkbox-label) {
  font-size: 0.84rem;
}
.short-total {
  margin-left: auto;
  font-size: 0.82rem;
  color: var(--label);
}
.short-total strong {
  color: var(--tint-blue-text);
}
.short-remove,
.short-add {
  appearance: none;
  border: none;
  background: transparent;
  color: var(--label);
  font: inherit;
  cursor: pointer;
  border-radius: 8px;
}
.short-remove {
  padding: 4px 8px;
}
.short-add {
  padding: 9px 12px;
  font-size: 0.84rem;
  font-weight: 600;
  color: var(--tint-blue-text);
  border: 1px dashed var(--tint-blue-border);
}
.short-remove:hover,
.short-add:hover:not(:disabled) {
  background: var(--tint-blue-bg);
}
.short-add:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
