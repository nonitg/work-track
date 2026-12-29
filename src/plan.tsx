import { weekdayName, weekdayOf } from "./dates";
import { formatTarget } from "./format";
import type { PlannedTemplate, State } from "./model";
import { NOTES, type Note } from "./plan-notes";
import { state, today } from "./store";
import { buildRows, plannedSets, plannedTemplates } from "./training";

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7];

function TemplateDay({ data, template, open }: { data: State; template: PlannedTemplate; open: boolean }) {
  const rows = buildRows(data, template, undefined);
  const sets = plannedSets(rows);
  return (
    <details open={open}>
      <summary class="line">
        <span class={`disc plate-${template.focus}`} aria-hidden="true">{weekdayName(template.weekday).slice(0, 2)}</span>
        <span class="grow">{template.name}</span>
        {sets > 0 && <span class="value">{sets} sets</span>}
      </summary>
      <div class="plan-day">
        {template.note && <p>{template.note}</p>}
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

function RestDay({ weekday }: { weekday: number }) {
  return (
    <div class="line">
      <span class="disc" aria-hidden="true">{weekdayName(weekday).slice(0, 2)}</span>
      <span class="grow">Rest</span>
    </div>
  );
}

export function PlanScreen() {
  const data = state.value!;
  const planned = plannedTemplates(data);
  return (
    <main>
      <section>
        <h2>Week</h2>
        {WEEKDAYS.map((weekday) => {
          const template = planned.find((candidate) => candidate.weekday === weekday);
          if (!template) return <RestDay key={weekday} weekday={weekday} />;
          return <TemplateDay key={weekday} data={data} template={template} open={weekday === weekdayOf(today.value)} />;
        })}
      </section>
      <section>
        <h2>Around the lifting</h2>
        {NOTES.map((note) => <NoteBlock key={note.title} {...note} />)}
      </section>
    </main>
  );
}
