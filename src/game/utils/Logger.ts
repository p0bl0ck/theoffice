interface Logger {
  info: (...args: unknown[]) => void;
  warn: (...args: unknown[]) => void;
  error: (...args: unknown[]) => void;
  debug: (...args: unknown[]) => void;
}

export function createLogger(tag: string): Logger {
  const prefix = () => `[${tag}] ${new Date().toISOString()}`;

  return {
    info: (...args) => console.log(prefix(), ...args),
    warn: (...args) => console.warn(prefix(), ...args),
    error: (...args) => console.error(prefix(), ...args),
    debug: (...args) => {
      if (localStorage.getItem("debug") === "true") {
        console.debug(prefix(), ...args);
      }
    },
  };
}
