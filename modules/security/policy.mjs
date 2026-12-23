/** @param {string} route @param {{action?:string}} d */
export function sensitive(route, d) {
  return (
    ["password", "enroll", "logoutAll", "send", "redeem"].includes(route) ||
    /** @type {Record<string,string[]>} */ ({
      aiControl: ["save", "test", "credential"],
      partners: ["tier", "merchant"],
      profiles: ["unpublish"],
      travel: ["settle", "record", "remove"],
      mail: ["send"],
      trips: ["delete"],
      board: ["remove"],
    })[route]?.includes(d.action || "")
  );
}
