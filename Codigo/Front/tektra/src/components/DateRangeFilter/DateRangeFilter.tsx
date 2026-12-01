import { useState, type MouseEvent } from 'react'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import Popover from '@mui/material/Popover'
import TextField from '@mui/material/TextField'
import { CalendarMonth, Close } from '@mui/icons-material'
import { DateCalendar } from '@mui/x-date-pickers/DateCalendar'
import { PickerDay } from '@mui/x-date-pickers/PickerDay'
import type { PickerDayProps } from '@mui/x-date-pickers/PickerDay'
import dayjs from 'dayjs'
import type { Dayjs } from 'dayjs'
import './DateRangeFilter.css'

export type DateRangeValue = {
  start: Dayjs | null
  end: Dayjs | null
}

type DateRangeFilterProps = {
  value: DateRangeValue
  onChange: (value: DateRangeValue) => void
  placeholder?: string
  maxDate?: Dayjs
}

function RangeDay(
  props: PickerDayProps & { rangeStart: Dayjs | null; rangeEnd: Dayjs | null },
) {
  const { rangeStart, rangeEnd, day, sx, ...pickerProps } = props

  const isStart = Boolean(rangeStart && day.isSame(rangeStart, 'day'))
  const isEnd = Boolean(rangeEnd && day.isSame(rangeEnd, 'day'))
  const hasSpan = Boolean(rangeStart && rangeEnd)
  const inSpan =
    hasSpan &&
    !day.isBefore(rangeStart!.startOf('day'), 'day') &&
    !day.isAfter(rangeEnd!.startOf('day'), 'day')
  const isMiddle = inSpan && !isStart && !isEnd
  const onlyStart = Boolean(rangeStart && !rangeEnd && day.isSame(rangeStart, 'day'))
  const selected = isStart || isEnd || onlyStart

  const extraSx = [
    isMiddle
      ? {
          borderRadius: 0,
          my: 0.25,
          bgcolor: 'rgba(18, 57, 41, 0.14)',
          '&:hover, &.Mui-focusVisible': { bgcolor: 'rgba(18, 57, 41, 0.22)' },
        }
      : undefined,
    isStart && hasSpan
      ? { borderTopLeftRadius: '50%', borderBottomLeftRadius: '50%', borderTopRightRadius: 0, borderBottomRightRadius: 0 }
      : undefined,
    isEnd && hasSpan
      ? { borderTopRightRadius: '50%', borderBottomRightRadius: '50%', borderTopLeftRadius: 0, borderBottomLeftRadius: 0 }
      : undefined,
    ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
  ].filter(Boolean)

  return (
    <PickerDay
      {...pickerProps}
      day={day}
      selected={selected}
      sx={extraSx.length > 0 ? extraSx : undefined}
    />
  )
}

function formatRangeLabel(value: DateRangeValue, placeholder: string): string {
  const { start, end } = value
  if (start && end) return `${start.format('DD/MM/YYYY')} — ${end.format('DD/MM/YYYY')}`
  if (start) return `${start.format('DD/MM/YYYY')} — ...`
  return placeholder
}

export function DateRangeFilter({
  value,
  onChange,
  placeholder = 'Data',
  maxDate = dayjs(),
}: DateRangeFilterProps) {
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null)
  const [draft, setDraft] = useState<{ from: Dayjs | null; to: Dayjs | null }>({ from: null, to: null })

  const open = Boolean(anchorEl)
  const hasValue = Boolean(value.start || value.end)

  function openPopover(event: MouseEvent<HTMLElement>) {
    setAnchorEl(event.currentTarget)
    setDraft({
      from: value.start?.startOf('day') ?? null,
      to: value.end?.startOf('day') ?? null,
    })
  }

  function closePopover() {
    setAnchorEl(null)
    setDraft({ from: null, to: null })
  }

  function applyRange(from: Dayjs, to: Dayjs) {
    let start = from.startOf('day')
    let end = to.startOf('day')
    if (start.isAfter(end)) {
      const tmp = start
      start = end
      end = tmp
    }
    onChange({ start, end })
    closePopover()
  }

  function handleCalendarChange(newValue: Dayjs | null) {
    if (!newValue) return
    const d = newValue.startOf('day')
    if (d.isAfter(maxDate, 'day')) return

    const { from, to } = draft
    if (!from || (from && to)) {
      setDraft({ from: d, to: null })
      return
    }

    if (d.isBefore(from)) {
      applyRange(d, from)
      return
    }

    applyRange(from, d)
  }

  function clearRange() {
    onChange({ start: null, end: null })
    closePopover()
  }

  return (
    <div className="date-range-filter">
      <TextField
        className="date-range-filter__field"
        size="small"
        value={hasValue ? formatRangeLabel(value, placeholder) : ''}
        placeholder={placeholder}
        onClick={openPopover}
        slotProps={{
          input: {
            readOnly: true,
            endAdornment: (
              <InputAdornment position="end">
                {hasValue ? (
                  <IconButton
                    size="small"
                    aria-label="Limpar intervalo de datas"
                    onClick={(event) => {
                      event.stopPropagation()
                      clearRange()
                    }}
                    edge="end"
                  >
                    <Close sx={{ fontSize: 16 }} />
                  </IconButton>
                ) : (
                  <CalendarMonth sx={{ fontSize: 18 }} />
                )}
              </InputAdornment>
            ),
          },
        }}
      />

      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={closePopover}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        slotProps={{ paper: { className: 'date-range-filter__popover' } }}
      >
        <div className="date-range-filter__inner">
          <span className="date-range-filter__title">Intervalo de datas</span>
          <p className="date-range-filter__hint">
            Clique na data inicial e depois na data final.
          </p>
          {draft.from && draft.to ? (
            <p className="date-range-filter__summary">
              {draft.from.format('DD/MM/YYYY')} — {draft.to.format('DD/MM/YYYY')}
            </p>
          ) : null}

          <DateCalendar
            value={draft.to ?? draft.from}
            onChange={handleCalendarChange}
            referenceDate={draft.from ?? draft.to ?? undefined}
            maxDate={maxDate}
            dayOfWeekFormatter={(date) => ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'][date.day()]}
            sx={{ width: '100%', maxWidth: 320, mx: 'auto' }}
            slots={{
              day: (dayProps) => (
                <RangeDay
                  {...dayProps}
                  rangeStart={draft.from}
                  rangeEnd={draft.to}
                />
              ),
            }}
          />

          <div className="date-range-filter__actions">
            <Button variant="outlined" color="inherit" size="small" onClick={closePopover}>
              Fechar
            </Button>
            {hasValue ? (
              <Button variant="outlined" color="inherit" size="small" onClick={clearRange}>
                Limpar
              </Button>
            ) : null}
          </div>
        </div>
      </Popover>
    </div>
  )
}
