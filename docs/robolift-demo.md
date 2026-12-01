# Robolift drawing demo

- `/robolift`: dimension-driven shaft/cabin drawing.
- `/robolift?drawing=garmarrodi`: parametric Garmarrodi plan, single/tunnel
  entrances, independent openings, validation and jointly checked suggestions.

This is a standalone copy of the drawing functionality in
`D:/Project/Robo_lift_2/Robo_Lift/src/app/dev/rectangle`. It uses this project's
Next.js/React runtime and local Vazirmatn font. It needs no RoboLift server,
database, session, environment variables, CAD runtime or external media assets.
It is available in development and production. The original RoboLift source
and its development-only/authentication rules are unchanged.

The source's intentional error-demo page is not part of this customer demo.
Components, styles, icons, geometry, form actions and suggestions are isolated
under `app/robolift`. Both geometry and suggestion modules are copied without
changes; this is a snapshot, not an automatically synchronized mirror.

Use the existing project commands: `pnpm dev` or `pnpm build` / `pnpm start`.
The basic drawing's server action performs numeric validation and pure geometry
calculations only; it does not persist or send form data to another service.
The Garmarrodi form keeps its data locally in React state.

For the tunnel workflow, select the two-opposite-entrances option, submit,
inspect the space error and suggested coupled dimensions, then explicitly
copy the proposal into the form and submit again. Suggestions concern the
modeled geometry and do not certify regulatory compliance.

To refresh the snapshot, copy the same drawing modules and preserve the local
route links, RTL scope, local icons, production-enabled action and Suspense
boundary around request-time query parameters. Do not copy auth, database
dependencies, the error demo, or the source's bottom-navigation spacing.
