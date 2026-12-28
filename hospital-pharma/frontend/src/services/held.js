const name = "carewell.held.v1";
export const held = {
  get(owner) {
    try {
      const data = JSON.parse(sessionStorage.getItem(name));
      if (data?.owner === owner && Array.isArray(data.bills)) return data.bills;
    } catch {
      return [];
    }
    return [];
  },
  set(owner, bills) {
    try {
      sessionStorage.setItem(name, JSON.stringify({ owner, bills }));
      return true;
    } catch {
      return false;
    }
  },
  clear() {
    try {
      sessionStorage.removeItem(name);
    } catch {
      return;
    }
  },
};
