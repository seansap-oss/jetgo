// Give session and capability reads priority over simultaneous feed loads.
// Writes, authentication and user-initiated translations never enter the queue.
export function createReadQueue() {
  let active = 0;
  const jobs = [];
  function pump() {
    while (active < 2 && jobs.length) {
      const next = jobs.shift();
      active++;
      Promise.resolve()
        .then(next.run)
        .then(next.resolve, next.reject)
        .finally(() => {
          active--;
          pump();
        });
    }
  }
  return function schedule(name, body, run) {
    const priority = name === "me" || name === "capabilities";
    const background =
      name === "browse" ||
      (["profiles", "ticker"].includes(name) && body.action === "public") ||
      (name === "stories" && body.action === "read");
    if (!priority && !background) return run();
    return new Promise((resolve, reject) => {
      const job = { run, resolve, reject };
      if (priority) jobs.unshift(job);
      else jobs.push(job);
      queueMicrotask(pump);
    });
  };
}
