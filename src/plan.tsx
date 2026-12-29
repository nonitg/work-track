import { weekdayName, weekdayOf } from "./dates";
import { formatTarget } from "./format";
import type { State, Template } from "./model";
import { NOTES, type Note } from "./plan-notes";
import { state, today } from "./store";
import { buildRows } from "./training";

const REST_DAYS: Record<number, string> = { 6: "Sport or rest", 7: "Rest" };

function TemplateDay({ data, template, open }: { data: State; template: Template; open: boolean }) {
  const rows = buildRows(data, template, undefined);
  const sets = rows.reduce((sum, row) => sum + row.item.sets, 0);
  return (
    <details open={open}>
      <summary class="line">
        <span class={`disc plate-${template.focus}`} aria-hidden="true">{weekdayName(template.weekday).slice(0, 2)}</span>
        <span class="grow">{template.name}</span>
        <span class="value">{sets} sets</span>
      </summary>
      <div class="plan-day">
        {rows.map(({ exercise, item }) => (
          <div key={exercise.id} class="plan-lift">
            <a href={`#/lift/${exercise.id}`}>
              <strong>{exercise.name}</strong>
              <span>{formatTarget(item, exercise)}</span>
            </a>
            {item.note && <p>{item.note}</p>}
          </div>
        ))}
      </div>
    </details>
  );
}

function NoteBlock({ title, intro, rows, points }: Note) {
  return (
    <details>
      <summary class="line"><span class="grow">{title}</span></summary>
      <div class="plan-day">
        {intro && <p>{intro}</p>}
        {rows && (
          <dl>
            {rows.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
          </dl>
        )}
        {points && <ul class="steps">{points.map((point) => <li key={point}>{point}</li>)}</ul>}
      </div>
    </details>
  );
}

export function PlanScreen() {
  const data = state.value!;
  const weekday = weekdayOf(today.value);
  return (
    <main>
      <section>
        <h2>Week</h2>
        {data.templates.map((template) => (
          <TemplateDay key={template.id} data={data} template={template} open={template.weekday === weekday} />
        ))}
        {Object.entries(REST_DAYS).map(([day, label]) => (
          <div key={day} class="line">
            <span class="disc">{weekdayName(Number(day)).slice(0, 2)}</span>
            <span class="grow">{label}</span>
          </div>
        ))}
      </section>
      <section>
        <h2>Around the lifting</h2>
        {NOTES.map((note) => <NoteBlock key={note.title} {...note} />)}
      </section>
    </main>
  );
}
