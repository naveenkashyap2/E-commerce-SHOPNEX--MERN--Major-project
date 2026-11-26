import { forwardRef } from 'react';

function Wrapper({ label, error, hint, required, htmlFor, children, className = '' }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={htmlFor} className="label">
          {label}
          {required && <span className="text-red-500"> *</span>}
        </label>
      )}
      {children}
      {hint && !error && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      {error && (
        <p className="mt-1 text-xs text-red-600" role="alert">
          {error.message || String(error)}
        </p>
      )}
    </div>
  );
}

export const TextField = forwardRef(function TextField({ label, error, hint, required, className = '', id, ...rest }, ref) {
  const fieldId = id || `f-${rest.name}`;
  return (
    <Wrapper label={label} error={error} hint={hint} required={required} htmlFor={fieldId} className={className}>
      <input id={fieldId} ref={ref} aria-invalid={Boolean(error)} className={`input ${error ? 'input-error' : ''}`} {...rest} />
    </Wrapper>
  );
});

export const SelectField = forwardRef(function SelectField({ label, error, hint, required, className = '', id, children, ...rest }, ref) {
  const fieldId = id || `f-${rest.name}`;
  return (
    <Wrapper label={label} error={error} hint={hint} required={required} htmlFor={fieldId} className={className}>
      <select id={fieldId} ref={ref} aria-invalid={Boolean(error)} className={`input ${error ? 'input-error' : ''}`} {...rest}>
        {children}
      </select>
    </Wrapper>
  );
});

export const TextAreaField = forwardRef(function TextAreaField({ label, error, hint, required, className = '', id, rows = 3, ...rest }, ref) {
  const fieldId = id || `f-${rest.name}`;
  return (
    <Wrapper label={label} error={error} hint={hint} required={required} htmlFor={fieldId} className={className}>
      <textarea id={fieldId} ref={ref} rows={rows} aria-invalid={Boolean(error)} className={`input ${error ? 'input-error' : ''}`} {...rest} />
    </Wrapper>
  );
});

export { Wrapper as FieldWrapper };
