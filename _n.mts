const { roadName, crossingName } = await import('./lib/nbi-names.ts');
const t = (r: string, c: string, s: string) => console.log(s, '|', r, '/', c, '→', roadName(r, s), '|', crossingName(c, s));
t('US64 US264BYP', 'CROATAN SOUND', 'NC'); t('US17 NC55', 'NEUSE R. & US70', 'NC'); t('US98 SR30', 'Apalachicola Bay', 'FL'); t('SH 73/SH 87 EB', 'NECHES RIVER', 'TX'); t('NC32 NC37 NC94', 'ALBEMARLE SOUND', 'NC'); t('I-59/I-20 EB', '15th St N to US 31', 'AL'); t('IS 95/IS 495', 'POTOMAC RIVER', 'MD'); t('US 50', 'CHOPTANK RIVER', 'MD'); t('SR237-RMP-2SR13RMPS-2 CS','X','GA');
