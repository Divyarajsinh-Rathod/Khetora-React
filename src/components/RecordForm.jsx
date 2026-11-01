import { useState } from "react";
import Field from "./Field.jsx";

const crops = ["Tomato", "Rice", "Chilli", "Wheat"];
const soils = ["Dry", "Medium", "Wet"];

const emptyForm = {
  farmer: "",
  crop: "Tomato",
  soil: "Medium",
  moisture: 50,
  date: new Date().toISOString().slice(0, 10),
  note: "",
};

// One form is used for both Create and Update.
// If "editing" has a record the form starts with its values, otherwise it starts empty.
function RecordForm({ editing, onSave, onCancel }) {
  const [form, setForm] = useState(editing || emptyForm);

  // One handler for every input: the input's name matches the key in the form object.
  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function handleSubmit(e) {
    e.preventDefault();
    onSave({ ...form, moisture: Number(form.moisture) });
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <h2>{editing ? "Update record" : "Add new record"}</h2>

      <Field label="Farmer name">
        <input name="farmer" value={form.farmer} onChange={handleChange} placeholder="Enter name" required />
      </Field>

      <Field label="Crop">
        <select name="crop" value={form.crop} onChange={handleChange}>
          {crops.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </Field>

      <Field label="Soil condition">
        <div className="radios">
          {soils.map((s) => (
            <label key={s}>
              <input type="radio" name="soil" value={s} checked={form.soil === s} onChange={handleChange} />
              {s}
            </label>
          ))}
        </div>
      </Field>

      <Field label="Soil moisture (0-100)">
        <input type="number" name="moisture" min="0" max="100" value={form.moisture} onChange={handleChange} required />
      </Field>

      <Field label="Date">
        <input type="date" name="date" value={form.date} onChange={handleChange} required />
      </Field>

      <Field label="Field note">
        <textarea name="note" rows="3" value={form.note} onChange={handleChange} placeholder="Write one useful observation" />
      </Field>

      <div className="actions">
        <button className="btn" type="submit">{editing ? "Update" : "Add record"}</button>
        {editing && (
          <button className="btn outline" type="button" onClick={onCancel}>Cancel</button>
        )}
      </div>
    </form>
  );
}

export default RecordForm;
