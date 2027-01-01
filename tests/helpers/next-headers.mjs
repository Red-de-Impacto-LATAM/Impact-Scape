let values = {};

export function setTestCookies(nextValues = {}) {
  values = { ...nextValues };
}

export async function cookies() {
  return {
    get(name) {
      return Object.hasOwn(values, name)
        ? { name, value: values[name] }
        : undefined;
    },
  };
}
