<script setup>
import { 단축인정분 } from '../../shared/constants'
import { 날짜요일표시, 시분변환 } from '../../shared/utils/timeFormat'
import { useShortDay } from '../composables/useShortDay'
import ToggleSection from '../../shared/components/ToggleSection.vue'
import CheckBox from '../../shared/components/CheckBox.vue'

const {
  단축여부, 단축항목, 단축가능날짜, 남은선택날짜, 단축추가, 단축수정, 단축삭제,
} = useShortDay()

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
      <CheckBox :model-value="항목.미출근" :크기="16" @update:model-value="단축수정(i, { 미출근: $event })">미출근 (반차·반반차)</CheckBox>
      <label v-if="!항목.미출근" class="short-time">
        출근
        <input type="time" class="select-field" :value="항목.출근시각" @change="단축수정(i, { 출근시각: $event.target.value })" />
      </label>
      <!-- 18시를 넘겨 퇴근할 때만 결과가 달라지므로 당일에만 보여 준다 -->
      <label v-if="!항목.미출근 && 항목.오늘" class="short-time">
        퇴근
        <input type="time" class="select-field" :value="항목.퇴근시각" @change="단축수정(i, { 퇴근시각: $event.target.value })" />
      </label>
      <span class="short-total">
        <template v-if="!항목.적용">지난 날 · 계산에서 제외</template>
        <template v-else>
          <template v-if="항목.오전분 > 0">오전 {{ 시분변환(항목.오전분) }} + </template><template v-if="항목.오전분 > 0 || 항목.추가분 > 0">인정 {{ 시분변환(단축인정분) }}</template><template v-if="항목.추가분 > 0"> + 18시 이후 {{ 시분변환(항목.추가분) }}</template>
          <strong> +{{ 시분변환(항목.반영분) }}</strong> 반영
        </template>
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
        12시~18시 인정분 <strong>5:00을 자동으로</strong> 더하고, 출근하면 12시 전에 일한 시간도 더해요.
        반차·반반차 시간은 <strong>‘현재까지 근무시간’에 이미 포함</strong>된 것으로 봅니다. 위 연차 / 반차 개수에는 넣지 마세요.
      </template>
      <template v-else>단축근무일을 추가하면 5시간이 자동으로 더해져요</template>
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
.short-time {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.84rem;
  color: var(--label);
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
