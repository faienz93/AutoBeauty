import { FieldErrors, FieldValues, Resolver } from 'react-hook-form';
import { Parsed } from './maintenanceRecord';

/** Lets react-hook-form use a parse function as its only validation. The submit handler receives the checked value. */
export const toResolver =
  <Input extends FieldValues, Output extends FieldValues>(parse: (input: Input) => Parsed<Input, Output>): Resolver<Input, unknown, Output> =>
  (input) => {
    const result = parse(input);
    if (result.ok) return { values: result.value, errors: {} };

    const errors = Object.fromEntries(Object.entries(result.errors).map(([field, message]) => [field, { type: 'validate', message }]));
    return { values: {}, errors: errors as FieldErrors<Input> };
  };
