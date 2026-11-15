import ActividadFormScreen from "./ActividadFormScreen";

export default function CrearActividadScreen({ navigation }: any) {
  return (
    <ActividadFormScreen
      navigation={navigation}
      headerTitulo="Agregar"
      headerCaption="Completa los campos obligatorios"
      labelGuardar="Agregar"
      iconoGuardar="arrow-forward"
      onGuardadoExitoso={(_resultado, nav) => nav.navigate("Tabs", { screen: "Home" })}
    />
  );
}
