import {useCallback, useState} from 'react';

import {FORM_CHECKBOXES, FORM_FIELDS, FORM_SWITCHES} from './screens';

type Form = {
  values: string[];
  checked: boolean[];
  on: boolean[];
  setValue: (index: number, value: string) => void;
  toggleChecked: (index: number) => void;
  toggleOn: (index: number) => void;
};

function replaced<T>(items: T[], index: number, item: T): T[] {
  return items.map((current, position) =>
    position === index ? item : current,
  );
}

/** The state of the form screen, kept the same way in every implementation. */
export function useForm(): Form {
  const [values, setValues] = useState(() => FORM_FIELDS.map(() => ''));
  const [checked, setChecked] = useState(() =>
    FORM_CHECKBOXES.map((_, index) => index % 2 === 0),
  );
  const [on, setOn] = useState(() =>
    FORM_SWITCHES.map((_, index) => index % 2 === 0),
  );

  return {
    values,
    checked,
    on,
    setValue: useCallback((index: number, value: string) => {
      setValues((current) => replaced(current, index, value));
    }, []),
    toggleChecked: useCallback((index: number) => {
      setChecked((current) => replaced(current, index, !current[index]));
    }, []),
    toggleOn: useCallback((index: number) => {
      setOn((current) => replaced(current, index, !current[index]));
    }, []),
  };
}
