<script setup>
import { 시분변환 } from '../../shared/utils/timeFormat'
import { 하루근무분, 하루최대분 } from '../../shared/constants'
import { useToday } from '../composables/useToday'
import { useTodayWork } from '../composables/useTodayWork'
import { useShortDay } from '../composables/useShortDay'
import TimeField from '../../shared/components/TimeField.vue'
import ClockField from '../../shared/components/ClockField.vue'
import CheckBox from '../../shared/components/CheckBox.vue'

const { 오늘재택가능여부 } = useToday()
const {
  오늘재택적용, 출근시각, 퇴근시각, 휴게자동, 휴게수동분, 오늘예상시간,
  자정넘김여부, 총체류분, 휴게분, 오늘예상분,
  오늘모드, 오늘모드설정,
} = useTodayWork()
const { 오늘단축 } = useShortDay()

const 입력모드들 = [
  { 키: '재택', 이름: '🏠 재택', 재택가능일만: true },
  { 키: '출퇴근', 이름: '출·퇴근으로 계산' },
  { 키: '직접', 이름: '직접 입력' },
]
const 휴게선택지 = [
  { 분: 0, 이름: '0분' },
  { 분: 30, 이름: '30분' },
  { 분: 45, 이름: '45분' },
  { 분: 60, 이름: '1시간' },
  { 분: 90, 이름: '1시간 30분' },
  { 분: 120, 이름: '2시간' },
]
</script>

<template>
  <div role="group" aria-labelledby="오늘예상라벨">
    <div class="today-header">
      <label id="오늘예상라벨" :for="!오늘단축 && 오늘모드 === '직접' ? '오늘예상' : undefined">오늘 예상 근무시간</label>
      <div v-if="!오늘단축" class="mode-switch" role="group" aria-label="입력 방식">
        <template v-for="모드 in 입력모드들" :key="모드.키">
          <button
            v-if="!모드.재택가능일만 || 오늘재택가능여부"
            type="button"
            :aria-pressed="오늘모드 === 모드.키"
            :class="{ active: 오늘모드 === 모드.키 }"
            @click="오늘모드설정(모드.키)"
          >{{ 모드.이름 }}</button>
        </template>
      </div>
    </div>

    <div v-if="오늘단축" class="wfh-active-card">
      <span class="wfh-active-icon">⏱️</span>
      <div class="wfh-active-body">
        <p class="wfh-active-title">오늘 단축근무 · <strong>{{ 시분변환(오늘단축.반영분) }}</strong> 반영</p>
        <p class="wfh-active-sub">
          위 단축근무 설정으로 계산하므로 오늘 시간을 따로 입력하지 않습니다.
          <template v-if="오늘단축.미출근">반차·반반차 시간은 이미 ‘현재까지 근무시간’에 포함된 것으로 보고 더하지 않습니다.</template>
        </p>
      </div>
    </div>

    <div v-else-if="오늘재택적용" class="wfh-active-card">
      <span class="wfh-active-icon">🏠</span>
      <div class="wfh-active-body">
        <p class="wfh-active-title">오늘 재택근무 · <strong>{{ 시분변환(하루근무분) }}</strong> 인정</p>
        <p class="wfh-active-sub">
          재택 {{ 시분변환(하루근무분) }}은 위 ‘현재까지 근무시간’에 포함해 입력해 주세요.
          여기서는 오늘 시간을 따로 더하지 않습니다.
        </p>
      </div>
    </div>

    <template v-else-if="오늘모드 === '출퇴근'">
      <div class="commute-grid">
        <ClockField id="출근" v-model="출근시각" 라벨="출근" placeholder="출근 시각" />
        <ClockField id="퇴근" v-model="퇴근시각" 라벨="퇴근 예상" placeholder="퇴근 시각" />
        <div class="commute-field">
          <label for="휴게수동" class="field-caption">휴게시간</label>
          <div class="break-row">
            <select
              id="휴게수동"
              v-model.number="휴게수동분"
              :disabled="휴게자동"
              class="select-field select-field--lg break-select"
            >
              <option v-for="선택 in 휴게선택지" :key="선택.분" :value="선택.분">{{ 선택.이름 }}</option>
            </select>
            <CheckBox v-model="휴게자동" class="auto-toggle" :크기="16">자동</CheckBox>
          </div>
        </div>
      </div>

      <div class="commute-result" :class="{ midnight: 자정넘김여부 }" aria-live="polite">
        <span class="result-tag">오늘 예상</span>
        <span class="result-time">{{ 시분변환(오늘예상분) }}</span>
        <span class="result-formula">
          체류 {{ 시분변환(총체류분) }} − 휴게 {{ 시분변환(휴게분) }}
          <template v-if="휴게자동">(자동)</template>
        </span>
        <span v-if="자정넘김여부" class="midnight-badge" title="퇴근 시각이 출근보다 빨라 다음 날로 계산">
          🌙 자정 넘김
        </span>
      </div>
    </template>

    <TimeField
      v-else
      id="오늘예상"
      v-model="오늘예상시간"
      :예시="['8:00']"
      빈값="0:00"
      :최대분="하루최대분"
    >
      <template #힌트>
        오늘 추가로 일할 시간 · <strong>현재까지에 더해</strong> 합산
        <span class="hint-extra">(기본 <code>0:00</code>)</span>
      </template>
    </TimeField>
  </div>
</template>

<style scoped>
.today-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 12px;
  margin-bottom: 12px;
}
.today-header > label {
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--text-soft);
}
.mode-switch {
  display: inline-flex;
  background: var(--surface-muted);
  border: 1px solid var(--input-border);
  border-radius: 10px;
  padding: 3px;
  gap: 2px;
}
.mode-switch button {
  appearance: none;
  border: none;
  background: transparent;
  padding: 6px 12px;
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--label);
  border-radius: 7px;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}
.mode-switch button:hover {
  color: var(--text-soft);
}
.mode-switch button.active {
  background: var(--elevated);
  color: var(--tint-blue-text);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
}

.wfh-active-card {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 16px;
  background: var(--tint-blue-bg);
  border: 1.5px solid var(--tint-blue-border);
  border-radius: 12px;
}
.wfh-active-icon {
  font-size: 1.5rem;
  line-height: 1.2;
}
.wfh-active-body {
  flex: 1;
  min-width: 0;
}
.wfh-active-title {
  font-size: 0.92rem;
  font-weight: 700;
  color: var(--tint-blue-text);
  margin: 0 0 4px;
}
.wfh-active-sub {
  font-size: 0.8rem;
  color: var(--text-soft);
  margin: 0;
  line-height: 1.55;
}

.commute-grid {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 12px;
}
.commute-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.break-row {
  display: flex;
  gap: 8px;
  align-items: center;
}
.break-select {
  flex: 1;
  min-width: 0;
}
.auto-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--text-soft);
  cursor: pointer;
  user-select: none;
  white-space: nowrap;
}
.commute-result {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 6px 12px;
  margin-top: 12px;
  padding: 12px 16px;
  background: var(--tint-green-bg);
  border: 1px solid var(--tint-green-border);
  border-radius: 12px;
}
.commute-result .result-tag {
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--tint-green-text);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
.commute-result .result-time {
  font-size: 1.15rem;
  font-weight: 800;
  color: var(--text);
  letter-spacing: -0.02em;
}
.commute-result .result-formula {
  font-size: 0.78rem;
  color: var(--text-soft);
  margin-left: auto;
}
.commute-result.midnight {
  background: var(--tint-indigo-bg);
  border-color: var(--tint-indigo-border);
}
.midnight-badge {
  flex-basis: 100%;
  font-size: 0.78rem;
  color: var(--tint-indigo-text);
  font-weight: 600;
}

@media (max-width: 640px) {
  .commute-grid {
    grid-template-columns: 1fr;
  }
  .commute-result .result-formula {
    margin-left: 0;
    flex-basis: 100%;
  }
}
</style>
