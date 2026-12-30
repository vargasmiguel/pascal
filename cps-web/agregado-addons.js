// --- agregado por la página web (cps-web/agregado-addons.js) ---
// Marca los elegidos en la página. Llamada otra vez con el radio ya leído, conserva los que él tiene.
export function marcarElegidos(ids) {
    folder();
    for (const row of rowsOf()) {
        if (ids.includes(row.id)) {
            ticks.set(row.id, ticks.get(row.id) ?? true);
        } else if (row.there) {
            ticks.set(row.id, true);
        } else if (!ticks.has(row.id)) {
            ticks.set(row.id, false);
        }
    }
}
