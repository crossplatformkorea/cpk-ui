/**
 * Type reference
 *
 * Reads the public components, the provider and the object types exported
 * beside them with the TypeScript checker: every prop and field with its type and its JSDoc
 * comment. scripts/check-prop-docs.js fails on a missing comment, and the
 * documentation site prints the same data as the tables under "Types".
 *
 * Props inherited from React Native (for example every `TextInput` prop of
 * EditText) are documented by React Native and are left out.
 */

const path = require('path');
const ts = require('typescript');

/**
 * @typedef {{name: string, type: string, optional: boolean,
 *   description: string, id: string}} Field
 * `id` is where the field is declared: a component and its exported props
 * type declare the same props, under one id.
 *
 * @typedef {{props: Field[], styleParts: Field[]}} ComponentReference
 * @typedef {{components: Record<string, ComponentReference>,
 *   types: Record<string, Field[]>}} DirectoryReference
 */

/**
 * @param {string} root The repository root.
 * @returns {Record<string, DirectoryReference>} By the directory of the
 * component, relative to the root.
 */
function typeReference(repositoryRoot) {
  const root = path.resolve(repositoryRoot);
  const sourceRoot = path.join(root, 'src');
  const indexPath = path.join(sourceRoot, 'index.tsx');
  const config = ts.parseJsonConfigFileContent(
    ts.readConfigFile(path.join(root, 'tsconfig.json'), ts.sys.readFile).config,
    ts.sys,
    root,
  );
  const program = ts.createProgram({
    rootNames: [indexPath],
    options: {...config.options, noEmit: true},
  });
  const checker = program.getTypeChecker();

  const isDeclaredHere = (symbol) =>
    (symbol.declarations || []).some((declaration) => {
      const file = declaration.getSourceFile().fileName;

      return file.startsWith(sourceRoot) && !file.includes('node_modules');
    });

  const field = (symbol) => {
    const [declaration] = symbol.declarations;
    const optional = Boolean(symbol.flags & ts.SymbolFlags.Optional);
    const type = checker.getTypeOfSymbol(symbol);

    return {
      name: symbol.name,
      // The type as the source writes it, `StyleProp<ViewStyle>`, reads
      // better than the union the checker expands it to.
      type: declaration.type
        ? declaration.type.getText().replace(/\s+/g, ' ')
        : checker.typeToString(
            optional ? checker.getNonNullableType(type) : type,
          ),
      optional,
      description: ts.displayPartsToString(
        symbol.getDocumentationComment(checker),
      ),
      id: `${path.relative(root, declaration.getSourceFile().fileName)}:${declaration.getStart()}`,
    };
  };

  /** The fields of an object type, or of every member of a union of them. */
  const fieldsOf = (type) => {
    const members = type.isUnion() ? type.types : [type];
    const fields = new Map();

    for (const member of members) {
      for (const symbol of checker.getPropertiesOfType(member)) {
        if (!fields.has(symbol.name) && isDeclaredHere(symbol)) {
          fields.set(symbol.name, symbol);
        }
      }
    }

    return [...fields.values()];
  };

  /** The props of a function or class component, or undefined for neither. */
  const propsOf = (type) => {
    const [signature] = [
      ...type.getCallSignatures(),
      // A class is a component when its instances render.
      ...type
        .getConstructSignatures()
        .filter((construct) => construct.getReturnType().getProperty('render')),
    ];
    const [parameter] = signature ? signature.getParameters() : [];

    return parameter ? fieldsOf(checker.getTypeOfSymbol(parameter)) : undefined;
  };

  const component = (type) => {
    const props = propsOf(type);

    if (!props) return undefined;

    const styles = props.find((prop) => prop.name === 'styles');
    const stylesType =
      styles && checker.getNonNullableType(checker.getTypeOfSymbol(styles));

    return {
      props: props.map(field),
      // The parts a `styles` prop accepts, when its type is one object type.
      styleParts:
        stylesType && !stylesType.isUnion()
          ? fieldsOf(stylesType).map(field)
          : [],
    };
  };

  const isPublicName = (name) =>
    /^[A-Z]/.test(name) && !/^[A-Z0-9_]+$/.test(name);

  const reference = {};
  const modules = program
    .getSourceFile(indexPath)
    .statements.filter(ts.isExportDeclaration)
    .map((statement) => statement.moduleSpecifier)
    .filter((specifier) => specifier && ts.isStringLiteral(specifier))
    .map((specifier) => specifier.text)
    .filter(
      (modulePath) =>
        modulePath.startsWith('./components/') || modulePath === './providers',
    );

  for (const modulePath of modules) {
    const file =
      program.getSourceFile(path.resolve(sourceRoot, `${modulePath}.tsx`)) ??
      program.getSourceFile(path.resolve(sourceRoot, modulePath, 'index.tsx'));
    const moduleSymbol = file && checker.getSymbolAtLocation(file);

    if (!moduleSymbol) {
      throw new Error(`Cannot read ${modulePath}`);
    }

    const directory = path
      .relative(root, path.dirname(file.fileName))
      .split(path.sep)
      .join('/');
    const entry = (reference[directory] ??= {components: {}, types: {}});

    for (const exported of checker.getExportsOfModule(moduleSymbol)) {
      if (!isPublicName(exported.name)) continue;

      const symbol =
        exported.flags & ts.SymbolFlags.Alias
          ? checker.getAliasedSymbol(exported)
          : exported;

      if (!(symbol.flags & ts.SymbolFlags.Value) || !symbol.valueDeclaration) {
        // An exported object type, such as the options of `snackbar.open()`
        // or one item of a list: an application fills in its fields too.
        const type = checker.getDeclaredTypeOfSymbol(symbol);
        const members = type.isUnion() ? type.types : [type];

        if (members.every((member) => member.flags & ts.TypeFlags.Object)) {
          const fields = fieldsOf(type).map(field);

          if (fields.length > 0) entry.types[exported.name] = fields;
        }
        continue;
      }

      const type = checker.getTypeOfSymbolAtLocation(
        symbol,
        symbol.valueDeclaration,
      );
      const described = component(type);

      if (described) {
        entry.components[exported.name] = described;
        continue;
      }

      // A namespace of components, such as Typography.Body1.
      for (const member of checker.getPropertiesOfType(type)) {
        if (!isPublicName(member.name) || !member.valueDeclaration) continue;

        const inner = component(
          checker.getTypeOfSymbolAtLocation(member, member.valueDeclaration),
        );

        if (inner) entry.components[`${exported.name}.${member.name}`] = inner;
      }
    }
  }

  return reference;
}

/**
 * What a component page prints from the source: the props, the parts of
 * `styles`, and the object types exported beside the component. A type whose
 * fields the page already prints is left out: `<Name>Props`, the type of
 * `styles`, the options a component spreads into its props, or a partial of
 * an earlier type.
 *
 * @param {string} root The repository root.
 */
function pageTypeReference(root) {
  const printed = ({name, type, optional, description}) => ({
    name,
    type,
    optional,
    description,
  });

  return Object.fromEntries(
    Object.entries(typeReference(root)).map(([directory, entry]) => {
      // Fields the page already prints, as a prop or as a part of `styles`.
      const onPage = new Set(
        Object.values(entry.components).flatMap((component) =>
          [...component.props, ...component.styleParts].map(
            (field) => field.id,
          ),
        ),
      );
      const seen = new Set();
      const types = {};

      for (const [name, fields] of Object.entries(entry.types)) {
        const key = fields.map((field) => field.id).join();

        if (
          /Props$/.test(name) ||
          seen.has(key) ||
          fields.every((field) => onPage.has(field.id))
        ) {
          continue;
        }
        seen.add(key);
        types[name] = fields.map(printed);
      }

      return [
        directory,
        {
          props: Object.fromEntries(
            Object.entries(entry.components).map(([name, component]) => [
              name,
              component.props.map(printed),
            ]),
          ),
          styleParts: Object.fromEntries(
            Object.entries(entry.components)
              .filter(([, component]) => component.styleParts.length > 0)
              .map(([name, component]) => [
                name,
                component.styleParts.map(printed),
              ]),
          ),
          types,
        },
      ];
    }),
  );
}

module.exports = {pageTypeReference, typeReference};
