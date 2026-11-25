import { useId, type ReactNode } from 'react'

/**
 * Nhãn + ô nhập + lỗi theo trường (.field / .inp / .ferr). `children` nhận id để gắn nhãn và
 * aria-describedby cho lỗi.
 */
export function Field(props: {
  label: ReactNode
  required?: boolean
  hint?: ReactNode
  error?: string
  className?: string
  children: (a11y: {
    id: string
    'aria-invalid': boolean
    'aria-describedby'?: string
  }) => ReactNode
}) {
  const id = useId()
  const errorId = `${id}-err`
  return (
    <div className={`field ${props.className ?? ''}`}>
      <label htmlFor={id}>
        {props.label}
        {props.required && (
          <>
            {' '}
            <i aria-hidden="true">*</i>
          </>
        )}
        {props.hint && <span className="font-normal text-muted"> {props.hint}</span>}
      </label>
      {props.children({
        id,
        'aria-invalid': Boolean(props.error),
        'aria-describedby': props.error ? errorId : undefined,
      })}
      {props.error && (
        <span id={errorId} className="ferr">
          {props.error}
        </span>
      )}
    </div>
  )
}
