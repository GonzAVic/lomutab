import React, { useReducer } from 'react'
import { Delete } from 'lucide-react'
import { cn } from '@/shared/utils'

const INITIAL = {
  display: '0',
  prevValue: null,
  operator: null,
  waitingForOperand: false,
}

function applyOp(a, op, b) {
  switch (op) {
    case '+': return a + b
    case '−': return a - b
    case '×': return a * b
    case '÷': return b !== 0 ? a / b : null
  }
}

function fmt(value) {
  if (value === null) return 'Error'
  const s = String(parseFloat(parseFloat(value).toPrecision(12)))
  return s.length > 12 ? parseFloat(value).toExponential(5) : s
}

function reducer(state, action) {
  switch (action.type) {
    case 'DIGIT': {
      const d = action.payload
      if (d === '.' && state.display.includes('.') && !state.waitingForOperand) return state
      if (state.waitingForOperand) {
        return { ...state, display: d === '.' ? '0.' : d, waitingForOperand: false }
      }
      const next = state.display === '0' && d !== '.' ? d : state.display + d
      return { ...state, display: next.length > 12 ? state.display : next }
    }
    case 'OPERATOR': {
      const current = parseFloat(state.display)
      if (state.operator && !state.waitingForOperand) {
        const result = applyOp(state.prevValue, state.operator, current)
        const displayed = fmt(result)
        return { display: displayed, prevValue: result ?? 0, operator: action.payload, waitingForOperand: true }
      }
      return { ...state, prevValue: current, operator: action.payload, waitingForOperand: true }
    }
    case 'EQUALS': {
      if (!state.operator || state.waitingForOperand) return state
      const result = applyOp(state.prevValue, state.operator, parseFloat(state.display))
      return { display: fmt(result), prevValue: null, operator: null, waitingForOperand: true }
    }
    case 'CLEAR':
      return INITIAL
    case 'TOGGLE_SIGN': {
      if (state.display === '0') return state
      const toggled = state.display.startsWith('-') ? state.display.slice(1) : '-' + state.display
      return { ...state, display: toggled }
    }
    case 'PERCENT': {
      const val = parseFloat(state.display)
      return { ...state, display: fmt(val / 100) }
    }
    case 'BACKSPACE': {
      if (state.waitingForOperand) return state
      const next = state.display.length > 1 ? state.display.slice(0, -1) : '0'
      return { ...state, display: next }
    }
    default:
      return state
  }
}

function CalcButton({ label, onClick, variant = 'default', wide = false }) {
  const base = 'flex items-center justify-center rounded-xl text-sm font-semibold transition-opacity active:opacity-70 select-none cursor-pointer h-full w-full'
  const variants = {
    default: 'bg-muted text-foreground hover:bg-muted/70',
    operator: 'bg-primary text-primary-foreground hover:bg-primary/80',
    function: 'bg-muted/50 text-muted-foreground hover:bg-muted',
  }
  return (
    <button
      className={cn(base, variants[variant], wide && 'col-span-2 justify-start pl-5')}
      onClick={onClick}
    >
      {label}
    </button>
  )
}

export default function Calculator() {
  const [state, dispatch] = useReducer(reducer, INITIAL)

  const d = (digit) => dispatch({ type: 'DIGIT', payload: digit })
  const op = (operator) => dispatch({ type: 'OPERATOR', payload: operator })

  const displayClass = state.display.length > 9 ? 'text-2xl' : state.display.length > 6 ? 'text-3xl' : 'text-4xl'

  return (
    <div className="flex h-full flex-col gap-1 p-2">
      {/* Display */}
      <div className="flex min-h-[3.5rem] items-end justify-end rounded-xl bg-muted/30 px-4 py-2">
        <div className="flex items-baseline gap-2">
          {state.operator && (
            <span className="text-sm text-muted-foreground">{state.operator}</span>
          )}
          <span className={cn('tabular-nums font-light tracking-tight', displayClass)}>
            {state.display}
          </span>
        </div>
      </div>

      {/* Buttons grid */}
      <div className="grid flex-1 grid-cols-4 grid-rows-5 gap-1">
        <CalcButton label={state.display !== '0' ? 'C' : 'AC'} onClick={() => dispatch({ type: 'CLEAR' })} variant="function" />
        <CalcButton label="+/−" onClick={() => dispatch({ type: 'TOGGLE_SIGN' })} variant="function" />
        <CalcButton label="%" onClick={() => dispatch({ type: 'PERCENT' })} variant="function" />
        <CalcButton label="÷" onClick={() => op('÷')} variant="operator" />

        <CalcButton label="7" onClick={() => d('7')} />
        <CalcButton label="8" onClick={() => d('8')} />
        <CalcButton label="9" onClick={() => d('9')} />
        <CalcButton label="×" onClick={() => op('×')} variant="operator" />

        <CalcButton label="4" onClick={() => d('4')} />
        <CalcButton label="5" onClick={() => d('5')} />
        <CalcButton label="6" onClick={() => d('6')} />
        <CalcButton label="−" onClick={() => op('−')} variant="operator" />

        <CalcButton label="1" onClick={() => d('1')} />
        <CalcButton label="2" onClick={() => d('2')} />
        <CalcButton label="3" onClick={() => d('3')} />
        <CalcButton label="+" onClick={() => op('+')} variant="operator" />

        <CalcButton label="0" onClick={() => d('0')} wide />
        <CalcButton label="." onClick={() => d('.')} />
        <CalcButton label="=" onClick={() => dispatch({ type: 'EQUALS' })} variant="operator" />
      </div>
    </div>
  )
}
