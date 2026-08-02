/** Minimal shape of Spring Data's Page<T> JSON -- only the fields this app
 * actually reads. */
export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}
