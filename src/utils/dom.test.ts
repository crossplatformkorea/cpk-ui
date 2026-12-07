import {setDomAttribute} from './dom';

describe('setDomAttribute', () => {
  const element = (): {
    setAttribute: jest.Mock;
    removeAttribute: jest.Mock;
  } => ({
    setAttribute: jest.fn(),
    removeAttribute: jest.fn(),
  });

  it('sets the attribute on a web element', () => {
    const node = element();

    setDomAttribute(node, 'aria-disabled', 'true');

    expect(node.setAttribute).toHaveBeenCalledWith('aria-disabled', 'true');
    expect(node.removeAttribute).not.toHaveBeenCalled();
  });

  it('removes the attribute when there is no value', () => {
    const node = element();

    setDomAttribute(node, 'aria-disabled', undefined);

    expect(node.removeAttribute).toHaveBeenCalledWith('aria-disabled');
    expect(node.setAttribute).not.toHaveBeenCalled();
  });

  it.each([null, undefined, 'view', {measure: jest.fn()}])(
    'leaves %p alone, as a native view has no attributes',
    (node) => {
      expect(() =>
        setDomAttribute(node, 'aria-disabled', 'true'),
      ).not.toThrow();
    },
  );
});
