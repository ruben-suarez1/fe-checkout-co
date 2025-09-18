import {
  reactExtension,
  BlockStack, InlineLayout, Heading, TextField, Select,
  useAttributes, useApplyAttributeChange, useBuyerJourneyIntercept,
} from '@shopify/ui-extensions-react/checkout';
import {useEffect, useMemo, useState} from 'react';

export default reactExtension('purchase.checkout.block.render', () => <Extension />);

type Opt = {label:string; value:string};

const DEPARTAMENTOS: Opt[] = [
  {label:'Seleccione', value:'--'},
  {label:'Antioquia', value:'05'},
  {label:'Bogotá', value:'11'},
  {label:'Cundinamarca', value:'25'},
  {label:'Valle del Cauca', value:'76'},
];

const CIUDADES: Record<string, Opt[]> = {
  '--': [{label:'Seleccione', value:''}],
  '05': [{label:'Medellín', value:'Medellín'}, {label:'Envigado', value:'Envigado'}],
  '11': [{label:'Bogotá', value:'Bogotá'}],
  '25': [{label:'Soacha', value:'Soacha'}, {label:'Chía', value:'Chía'}],
  '76': [{label:'Cali', value:'Cali'}, {label:'Palmira', value:'Palmira'}],
};

// helpers
const isEmpty = (v:string) => !v || v.trim() === '';
const isNum   = (v:string) => /^[0-9.\-]+$/.test(v);
const isCC    = (v:string) => /^[0-9]{6,12}$/.test(v);
const isNIT   = (v:string) => /^[0-9]{7,10}(-[0-9])?$/.test(v);

function Extension() {
  const rawAttrs = useAttributes();                    // Puede ser objeto o Map (según versión)
  const applyAttr = useApplyAttributeChange();

  const getAttr = (k:string): string => {
    if (!rawAttrs) return '';
    // Map-like
    // @ts-ignore (por si compilas con TS estricto)
    if (typeof rawAttrs.get === 'function') return rawAttrs.get(k) ?? '';
    // Object-like
    // @ts-ignore
    return (rawAttrs[k] as string) ?? '';
  };

  const persist = (key:string, value:string) =>
    applyAttr({type:'updateAttribute', key, value});

  const [nombres, setNombres]     = useState<string>(getAttr('fe_nombres'));
  const [apellidos, setApellidos] = useState<string>(getAttr('fe_apellidos'));
  const [tipoDoc, setTipoDoc]     = useState<string>(getAttr('fe_tipo_doc') || 'CC');
  const [numDoc, setNumDoc]       = useState<string>(getAttr('fe_num_doc'));
  const [dep, setDep]             = useState<string>(getAttr('fe_dep') || '--');
  const [ciudad, setCiudad]       = useState<string>(getAttr('fe_ciudad'));

  const ciudadesOptions = useMemo(() => CIUDADES[dep] ?? CIUDADES['--'], [dep]);

  // Si el departamento cambia, resetea ciudad si ya no es válida
  useEffect(() => {
    if (!ciudadesOptions.find(o => o.value === ciudad)) {
      setCiudad('');
      persist('fe_ciudad', '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dep]);

  // Bloqueo para avanzar si falta info o el doc no cumple
  useBuyerJourneyIntercept(({canBlockProgress}) => {
    const faltantes = isEmpty(nombres) || isEmpty(apellidos) || isEmpty(numDoc) || dep === '--' || isEmpty(ciudad);
    const docInvalido =
      (tipoDoc === 'CC' && !isCC(numDoc)) ||
      (tipoDoc === 'CE' && !isNum(numDoc)) ||
      (tipoDoc === 'NIT' && !isNIT(numDoc));

    if ((faltantes || docInvalido) && canBlockProgress) {
      return {
        behavior: 'block',
        reason: docInvalido ? 'Revisa el número del documento' : 'Completa los datos de facturación electrónica',
      };
    }
  });

  return (
    <BlockStack spacing="loose">
      <Heading level={2}>Facturación electrónica</Heading>

      <InlineLayout columns={['1fr','1fr']} spacing="base">
        <TextField label="Nombres" value={nombres}
          onChange={(v)=>{ setNombres(v); persist('fe_nombres', v); }} required />
        <TextField label="Apellidos" value={apellidos}
          onChange={(v)=>{ setApellidos(v); persist('fe_apellidos', v); }} required />
      </InlineLayout>

      <InlineLayout columns={['1fr','1fr']} spacing="base">
        <Select label="Tipo de documento" value={tipoDoc}
          options={[
            {label:'Cédula de ciudadanía', value:'CC'},
            {label:'NIT', value:'NIT'},
            {label:'Cédula de extranjería', value:'CE'},
          ]}
          onChange={(v)=>{ setTipoDoc(v); persist('fe_tipo_doc', v); }} />
        <TextField label="Número de documento" value={numDoc}
          onChange={(v)=>{ setNumDoc(v); persist('fe_num_doc', v); }}
          inputMode="numeric" required />
      </InlineLayout>

      <InlineLayout columns={['1fr','1fr']} spacing="base">
        <Select label="Departamento" value={dep} options={DEPARTAMENTOS}
          onChange={(v)=>{ setDep(v); persist('fe_dep', v); }} required />
        <Select label="Ciudad" value={ciudad} options={ciudadesOptions}
          onChange={(v)=>{ setCiudad(v); persist('fe_ciudad', v); }} required />
      </InlineLayout>
    </BlockStack>
  );
}
