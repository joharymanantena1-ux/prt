/** La seule boucle d'animation du site. Une tâche rend `true` pour continuer à
 *  l'image suivante ; sans tâche, la boucle s'arrête. Le navigateur la suspend
 *  de lui-même quand l'onglet est caché. */
type Task = (time: number) => boolean | void;
const tasks = new Set<Task>();
let frame = 0;

const run = (time: number) => {
  frame = 0;
  for (const task of [...tasks]) if (!task(time)) tasks.delete(task);
  if (tasks.size && !frame) frame = requestAnimationFrame(run);
};

export const onFrame = (task: Task) => {
  tasks.add(task);
  if (!frame) frame = requestAnimationFrame(run);
};
export const stop = (task: Task) => {
  tasks.delete(task);
};
