type DomElement = {
  setAttribute: (name: string, value: string) => void;
  removeAttribute: (name: string) => void;
};

const isDomElement = (value: unknown): value is DomElement =>
  typeof value === 'object' &&
  value !== null &&
  'setAttribute' in value &&
  'removeAttribute' in value;

/**
 * Sets an attribute on the element behind a ref on the web, or removes it
 * when `value` is `undefined`. Does nothing for a native view.
 *
 * For the few attributes react-native-web will not pass through as props.
 */
export function setDomAttribute(
  node: unknown,
  name: string,
  value: string | undefined,
): void {
  if (!isDomElement(node)) {
    return;
  }

  if (value === undefined) {
    node.removeAttribute(name);
  } else {
    node.setAttribute(name, value);
  }
}
