if (typeof window !== 'undefined') {
  type URLConstructorWithCanParse = typeof URL & {
    canParse?: (input: string, base?: string) => boolean;
  };
  const URLCtor: URLConstructorWithCanParse | null =
    typeof URL !== 'undefined' ? (URL as URLConstructorWithCanParse) : null;
  if (URLCtor && typeof URLCtor.canParse !== 'function') {
    URLCtor.canParse = (input: string, base?: string) => {
      try {
        // Use the browser's URL constructor
        return !!new URL(input, base);
      } catch {
        return false;
      }
    };
  }
}
