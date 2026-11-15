import ActividadFormScreen from "./ActividadFormScreen";

export default function EditarActividadScreen({ navigation, route }: any) {
  const actividad = route.params.actividad;

  return (
    <ActividadFormScreen
      navigation={navigation}
      actividadInicial={actividad}
      mostrarTicketAlEditar={route.params.mostrarTicketAlEditar === true}
      headerTitulo="Editar"
      headerCaption="Modifica los campos que necesites"
      labelGuardar="Guardar"
      iconoGuardar="checkmark"
      onGuardadoExitoso={(actualizada, nav) => {
        nav.navigate({
          name: "HomeMain",
          params: { actividadActualizada: actualizada },
          merge: true,
        });
      }}
    />
  );
}
