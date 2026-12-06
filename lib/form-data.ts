export function formValues(data: FormData) {
  return Object.fromEntries([...data.entries()].filter(([key]) => !key.startsWith("$ACTION_")));
}
export function field(data: FormData, key: string) {
  const value = data.get(key);
  return typeof value === "string" ? value : "";
}
export function formNumber(data: FormData, key: string) {
  const value = field(data, key).trim();
  return value === "" ? null : Number(value);
}
export function files(data: FormData, key: string) {
  return data.getAll(key).filter((value): value is File => value instanceof File && value.size > 0);
}
