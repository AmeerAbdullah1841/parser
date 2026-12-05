import Field from './Field.jsx';

// An editable list of entries (education, experience, projects…).
// `fields` describes the inputs each entry has; `emptyItem` is what "+ Add" creates.
export default function ListSection({ title, items, fields, emptyItem, onChange }) {
  function updateItem(index, key, value) {
    onChange(items.map((item, i) => (i === index ? { ...item, [key]: value } : item)));
  }

  function removeItem(index) {
    onChange(items.filter((_, i) => i !== index));
  }

  return (
    <section className="card">
      <div className="card-head">
        <h2>{title}</h2>
        <button type="button" className="button-ghost" onClick={() => onChange([...items, emptyItem])}>
          + Add
        </button>
      </div>

      {items.length === 0 && <p className="muted">Nothing added yet.</p>}

      {items.map((item, index) => (
        <div className="list-item" key={index}>
          <div className="fields">
            {fields.map((field) => (
              <Field
                key={field.key}
                {...field}
                value={item[field.key]}
                onChange={(value) => updateItem(index, field.key, value)}
              />
            ))}
          </div>
          <button type="button" className="button-link danger" onClick={() => removeItem(index)}>
            Remove
          </button>
        </div>
      ))}
    </section>
  );
}
