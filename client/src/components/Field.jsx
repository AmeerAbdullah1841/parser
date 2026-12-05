// One labelled form input. `type` decides how the value is edited:
//   text     → single-line input        (value: string)
//   textarea → multi-line input         (value: string)
//   csv      → comma-separated input    (value: array of strings)
//   lines    → one entry per line       (value: array of strings)
export default function Field({ label, type = 'text', value, onChange, wide, placeholder }) {
  let input;

  if (type === 'csv') {
    input = (
      <input
        value={value.join(', ')}
        onChange={(e) => onChange(e.target.value.split(/,\s*/))}
        placeholder={placeholder}
      />
    );
  } else if (type === 'lines') {
    input = (
      <textarea
        rows={4}
        value={value.join('\n')}
        onChange={(e) => onChange(e.target.value.split('\n'))}
        placeholder={placeholder}
      />
    );
  } else if (type === 'textarea') {
    input = (
      <textarea rows={3} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    );
  } else {
    input = <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />;
  }

  return (
    <label className={wide || type !== 'text' ? 'field field-wide' : 'field'}>
      <span>{label}</span>
      {input}
    </label>
  );
}
