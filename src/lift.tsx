import { LineChart } from "./chart";
import { shortDate } from "./dates";
import { formatSet, formatSets } from "./format";
import { strengthPoints } from "./progress";
import { state, today } from "./store";
import { bestSet, sessionsOf } from "./training";

export function LiftScreen({ exerciseId }: { exerciseId: number }) {
  const data = state.value!;
  const exercise = data.exercises.find(({ id }) => id === exerciseId);
  if (!exercise) return <main><p>This exercise is no longer in the plan.</p></main>;

  const sessions = sessionsOf(data, exerciseId);
  const best = bestSet(sessions.flatMap(({ sets }) => sets));
  const loaded = !!best?.[0];

  return (
    <main>
      <div class="heading">
        <h1 class="title small">{exercise.name}</h1>
        <button class="button" onClick={() => history.back()}>Back</button>
        <p>{best ? `Best set ${formatSet(best, exercise.unit)}` : "Nothing logged yet"}</p>
      </div>
      {sessions.length > 0 && (
        <section>
          <h2>{loaded ? "Estimated one-rep max" : "Best set"}</h2>
          <LineChart
            points={strengthPoints(data, exerciseId)}
            unit={loaded ? "lb" : exercise.unit}
            label={`${exercise.name} strength over time`}
          />
        </section>
      )}
      <section>
        <h2>Every session</h2>
        {sessions.toReversed().map(({ date, sets }) => (
          <a key={date} class="line" href={`#/day/${date}`}>
            <span class="grow">{formatSets(sets, exercise.unit)}</span>
            <span class="value date">{shortDate(date, today.value)}</span>
          </a>
        ))}
      </section>
    </main>
  );
}
