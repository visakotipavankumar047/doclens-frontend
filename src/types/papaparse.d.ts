declare module 'papaparse' {
  const Papa: {
    unparse(data: unknown, config?: { escapeFormulae?: boolean }): string;
  };
  export default Papa;
}
