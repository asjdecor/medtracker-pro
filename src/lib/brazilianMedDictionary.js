// Curated Brazilian prescription medications, clinical guides, Farmácia Popular tags,
// active-ingredient aliases, clinical abbreviations, and offline handwriting/fragment decoder.

export const BRAZILIAN_MEDICATIONS = [
  { name: 'Losartana Potássica', ingredient: 'losartana', aliases: ['aradois', 'cozaar', 'corus', 'losartan'], dosages: ['25 mg', '50 mg', '100 mg'], form: 'comprimido', farmaciaPopular: true, spacingGroup: 'bp', guide: { purpose: 'Controla a pressão arterial e protege o coração e os rins.', howToTake: 'Pode tomar com ou sem alimento, sempre no mesmo horário.', watchOut: 'Tontura ao levantar rápido, fraqueza ou inchaço incomum.' } },
  { name: 'Hidroclorotiazida', ingredient: 'hidroclorotiazida', aliases: ['clorana', 'hctz'], dosages: ['12,5 mg', '25 mg', '50 mg'], form: 'comprimido', farmaciaPopular: true, spacingGroup: 'diuretic', guide: { purpose: 'Diurético para pressão alta e redução de inchaço.', howToTake: 'Preferir pela manhã para evitar idas ao banheiro de madrugada.', watchOut: 'Cãibras, boca seca ou tontura.' } },
  { name: 'Enalapril', ingredient: 'enalapril', aliases: ['renitec', 'vasopril'], dosages: ['5 mg', '10 mg', '20 mg'], form: 'comprimido', farmaciaPopular: true, spacingGroup: 'bp', guide: { purpose: 'Controla a pressão arterial e ajuda na função cardíaca.', howToTake: 'Tomar no horário combinado, com ou sem alimentos.', watchOut: 'Tosse seca persistente, tontura ou inchaço nos lábios (procure atendimento se ocorrer).' } },
  { name: 'Captopril', ingredient: 'captopril', aliases: ['capoten'], dosages: ['25 mg', '50 mg'], form: 'comprimido', farmaciaPopular: true, spacingGroup: 'bp', guide: { purpose: 'Reduz a pressão arterial.', howToTake: 'Melhor absorção 1 hora antes das refeições.', watchOut: 'Tosse seca persistente ou queda brusca de pressão.' } },
  { name: 'Anlodipino', ingredient: 'anlodipino', aliases: ['norvasc', 'pressat', 'cordarex'], dosages: ['5 mg', '10 mg'], form: 'comprimido', farmaciaPopular: true, spacingGroup: 'bp', guide: { purpose: 'Controla pressão alta e angina.', howToTake: 'Tomar 1 vez ao dia no mesmo horário.', watchOut: 'Inchaço nos tornozelos/pés ou rubor facial.' } },
  { name: 'Atenolol', ingredient: 'atenolol', aliases: ['atenol', 'angipress'], dosages: ['25 mg', '50 mg', '100 mg'], form: 'comprimido', farmaciaPopular: true, spacingGroup: 'bp', guide: { purpose: 'Controla pressão arterial e ritmo cardíaco.', howToTake: 'Não interrompa de repente sem falar com o médico.', watchOut: 'Batimentos muito lentos, cansaço extremo ou tontura.' } },
  { name: 'Propranolol', ingredient: 'propranolol', aliases: ['rebaten'], dosages: ['10 mg', '40 mg'], form: 'comprimido', farmaciaPopular: true, spacingGroup: 'bp', guide: { purpose: 'Pressão arterial, arritmia, tremor ou prevenção de enxaqueca.', howToTake: 'Não pare o uso abruptamente.', watchOut: 'Falta de ar (atenção se tiver asma) ou batimentos lentos.' } },
  { name: 'Carvedilol', ingredient: 'carvedilol', aliases: ['coreg', 'divelol'], dosages: ['3,125 mg', '6,25 mg', '12,5 mg', '25 mg'], form: 'comprimido', farmaciaPopular: true, spacingGroup: 'bp', guide: { purpose: 'Protege o coração e controla a pressão.', howToTake: 'Tomar junto com alimento para evitar queda de pressão.', watchOut: 'Tontura ao levantar, falta de ar ou ganho súbito de peso.' } },
  { name: 'Metoprolol (Succinato)', ingredient: 'metoprolol', aliases: ['selozok', 'seloken'], dosages: ['25 mg', '50 mg', '100 mg'], form: 'comprimido', farmaciaPopular: true, spacingGroup: 'bp', guide: { purpose: 'Pressão alta, arritmia e proteção cardíaca.', howToTake: 'Engolir inteiro sem esmagar ou mastigar.', watchOut: 'Pulso muito baixo ou tontura intensa.' } },
  { name: 'Valsartana', ingredient: 'valsartana', aliases: ['diovan', 'tareg'], dosages: ['80 mg', '160 mg', '320 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'bp', guide: { purpose: 'Controle da pressão arterial e insuficiência cardíaca.', howToTake: 'Tomar no mesmo horário todos os dias.', watchOut: 'Tontura ou fraqueza.' } },
  { name: 'Furosemida', ingredient: 'furosemida', aliases: ['lasix'], dosages: ['40 mg'], form: 'comprimido', farmaciaPopular: true, spacingGroup: 'diuretic', guide: { purpose: 'Elimina excesso de líquido e reduz inchaço.', howToTake: 'Tomar pela manhã (ou última dose até 16h) para não acordar à noite.', watchOut: 'Cãibras, fraqueza ou sede excessiva.' } },
  { name: 'Espironolactona', ingredient: 'espironolactona', aliases: ['aldactone'], dosages: ['25 mg', '50 mg', '100 mg'], form: 'comprimido', farmaciaPopular: true, spacingGroup: 'diuretic', guide: { purpose: 'Diurético poupador de potássio para pressão e coração.', howToTake: 'Tomar preferencialmente após o café da manhã ou almoço.', watchOut: 'Evitar excesso de suplementos de potássio sem orientação.' } },
  { name: 'Indapamida', ingredient: 'indapamida', aliases: ['natrilix'], dosages: ['1,5 mg', '2,5 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'diuretic', guide: { purpose: 'Diurético leve para controle da pressão.', howToTake: 'Tomar pela manhã, inteiro, com água.', watchOut: 'Cãibras ou tontura.' } },
  { name: 'Clortalidona', ingredient: 'clortalidona', aliases: ['higroton'], dosages: ['12,5 mg', '25 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'diuretic', guide: { purpose: 'Diurético para controle de pressão arterial.', howToTake: 'Tomar pela manhã junto com o café.', watchOut: 'Boca seca, cãibras ou tontura.' } },
  { name: 'AAS (Ácido Acetilsalicílico)', ingredient: 'acido acetilsalicilico', aliases: ['aspirina', 'somalgin', 'bufferin', 'aas'], dosages: ['100 mg', '500 mg'], form: 'comprimido', farmaciaPopular: true, spacingGroup: 'antiplatelet', guide: { purpose: 'Em dose de 100 mg protege contra infarto e AVC.', howToTake: 'Tomar após o almoço ou refeição para proteger o estômago.', watchOut: 'Dor no estômago, fezes escuras ou sangramentos fáceis.' } },
  { name: 'Clopidogrel', ingredient: 'clopidogrel', aliases: ['plavix', 'plagrel'], dosages: ['75 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'antiplatelet', guide: { purpose: 'Evita formação de coágulos nas artérias.', howToTake: 'Tomar 1x ao dia; não pare sem ordem do cardiologista.', watchOut: 'Manchas roxas, sangramento nasal ou na gengiva.' } },
  { name: 'Rivaroxabana', ingredient: 'rivaroxabana', aliases: ['xarelto'], dosages: ['10 mg', '15 mg', '20 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'anticoagulant', guide: { purpose: 'Anticoagulante para prevenir trombose e AVC.', howToTake: 'Doses de 15 mg e 20 mg devem ser tomadas junto com alimento.', watchOut: 'Qualquer sangramento anormal ou queda com batida na cabeça.' } },
  { name: 'Apixabana', ingredient: 'apixabana', aliases: ['eliquis'], dosages: ['2,5 mg', '5 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'anticoagulant', guide: { purpose: 'Anticoagulante para prevenção de coágulos.', howToTake: 'Tomar rigorosamente a cada 12 horas.', watchOut: 'Sangramentos ou hematomas incomuns.' } },
  { name: 'Varfarina', ingredient: 'varfarina', aliases: ['marevan', 'coumadin'], dosages: ['5 mg'], form: 'comprimido', farmaciaPopular: true, spacingGroup: 'anticoagulant', guide: { purpose: 'Anticoagulante controlado pelo exame de INR.', howToTake: 'Seguir exatamente os dias e frações prescritos.', watchOut: 'Manter consumo constante de folhas verdes; atenção a sangramentos.' } },
  { name: 'Amiodarona', ingredient: 'amiodarona', aliases: ['ancoron', 'atlansil'], dosages: ['200 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'heart', guide: { purpose: 'Controla arritmias cardíacas.', howToTake: 'Tomar sempre igual (com ou sem comida).', watchOut: 'Sensibilidade ao sol (use protetor), tosse ou alteração na tireoide.' } },
  { name: 'Digoxina', ingredient: 'digoxina', aliases: ['digoxina'], dosages: ['0,25 mg'], form: 'comprimido', farmaciaPopular: true, spacingGroup: 'heart', guide: { purpose: 'Fortalece o batimento do coração e controla arritmia.', howToTake: 'Dose precisa; nunca dobre se esquecer.', watchOut: 'Náusea, perda de apetite ou visão amarelada/turva.' } },
  { name: 'Sinvastatina', ingredient: 'sinvastatina', aliases: ['zocor', 'sinvascor'], dosages: ['10 mg', '20 mg', '40 mg'], form: 'comprimido', farmaciaPopular: true, spacingGroup: 'statin', guide: { purpose: 'Reduz o colesterol ruim e protege as artérias.', howToTake: 'Preferir tomar à noite (antes de dormir).', watchOut: 'Dor muscular intensa e sem causa aparente.' } },
  { name: 'Atorvastatina', ingredient: 'atorvastatina', aliases: ['lipitor', 'citalor'], dosages: ['10 mg', '20 mg', '40 mg', '80 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'statin', guide: { purpose: 'Controla colesterol e triglicérides.', howToTake: 'Pode tomar em qualquer horário fixo do dia.', watchOut: 'Dores musculares fortes ou urina muito escura.' } },
  { name: 'Rosuvastatina', ingredient: 'rosuvastatina', aliases: ['crestor', 'rosuvas', 'vivacor'], dosages: ['5 mg', '10 mg', '20 mg', '40 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'statin', guide: { purpose: 'Reduz o colesterol LDL.', howToTake: 'Tomar 1x ao dia, com ou sem comida.', watchOut: 'Dores ou fraqueza muscular persistente.' } },
  { name: 'Metformina', ingredient: 'metformina', aliases: ['glifage', 'dimefor', 'glucoformin'], dosages: ['500 mg', '850 mg', '1000 mg'], form: 'comprimido', farmaciaPopular: true, spacingGroup: 'diabetes', guide: { purpose: 'Controla o açúcar no sangue (diabetes tipo 2).', howToTake: 'Tomar junto ou logo após as refeições para evitar dor de barriga.', watchOut: 'Desconforto abdominal no início; avisar antes de exames com contraste.' } },
  { name: 'Glifage XR', ingredient: 'metformina', aliases: ['metformina xr', 'glifage'], dosages: ['500 mg', '750 mg', '1000 mg'], form: 'comprimido', farmaciaPopular: true, spacingGroup: 'diabetes', guide: { purpose: 'Metformina de liberação prolongada para diabetes.', howToTake: 'Engolir inteiro após o jantar (não partir o comprimido).', watchOut: 'Pode aparecer casca do comprimido nas fezes (é normal).' } },
  { name: 'Glibenclamida', ingredient: 'glibenclamida', aliases: ['daonil'], dosages: ['5 mg'], form: 'comprimido', farmaciaPopular: true, spacingGroup: 'diabetes', guide: { purpose: 'Estimula a liberação de insulina para baixar a glicose.', howToTake: 'Tomar logo antes da primeira refeição principal.', watchOut: 'Risco de hipoglicemia (suor frio, tremor, confusão) se ficar sem comer.' } },
  { name: 'Gliclazida', ingredient: 'gliclazida', aliases: ['diamicron', 'azukon'], dosages: ['30 mg', '60 mg'], form: 'comprimido', farmaciaPopular: true, spacingGroup: 'diabetes', guide: { purpose: 'Controla a glicemia no diabetes tipo 2.', howToTake: 'Tomar junto ao café da manhã; não esmagar versão MR.', watchOut: 'Sinais de glicose baixa (tontura, suor frio).' } },
  { name: 'Glimepirida', ingredient: 'glimepirida', aliases: ['amaryl'], dosages: ['1 mg', '2 mg', '4 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'diabetes', guide: { purpose: 'Reduz a glicose sanguínea.', howToTake: 'Tomar antes ou durante o café da manhã.', watchOut: 'Hipoglicemia se pular refeições.' } },
  { name: 'Dapagliflozina', ingredient: 'dapagliflozina', aliases: ['forxiga'], dosages: ['10 mg'], form: 'comprimido', farmaciaPopular: true, spacingGroup: 'diabetes', guide: { purpose: 'Ajuda no controle do diabetes, coração e rins.', howToTake: 'Tomar pela manhã; beber bastante água durante o dia.', watchOut: 'Ardência ao urinar ou infecção urinária.' } },
  { name: 'Empagliflozina', ingredient: 'empagliflozina', aliases: ['jardiance'], dosages: ['10 mg', '25 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'diabetes', guide: { purpose: 'Proteção cardíaca/renal e controle do diabetes.', howToTake: 'Tomar pela manhã; manter boa hidratação.', watchOut: 'Tontura ou desconforto urinário.' } },
  { name: 'Sitagliptina', ingredient: 'sitagliptina', aliases: ['januvia'], dosages: ['50 mg', '100 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'diabetes', guide: { purpose: 'Controla a glicose após as refeições.', howToTake: 'Pode ser tomado com ou sem alimentos.', watchOut: 'Dor abdominal intensa e persistente.' } },
  { name: 'Insulina NPH', ingredient: 'insulina nph', aliases: ['humulin n', 'novolin n'], dosages: ['10 UI', '20 UI'], form: 'injeção', farmaciaPopular: true, spacingGroup: 'insulin', guide: { purpose: 'Insulina de ação intermediária para controle basal da glicose.', howToTake: 'Homogeneizar suavemente sem agitar; alternar locais de aplicação.', watchOut: 'Manter frasco reserva na geladeira (nunca congelar). Atenção à hipoglicemia.' } },
  { name: 'Insulina Regular', ingredient: 'insulina regular', aliases: ['humulin r', 'novolin r'], dosages: ['10 UI'], form: 'injeção', farmaciaPopular: true, spacingGroup: 'insulin', guide: { purpose: 'Insulina de ação rápida antes das refeições.', howToTake: 'Aplicar cerca de 30 min antes da refeição, conforme prescrição.', watchOut: 'Sempre alimentar-se após aplicar para evitar queda da glicose.' } },
  { name: 'Levotiroxina Sódica (Puran T4)', ingredient: 'levotiroxina', aliases: ['puran', 'euthyrox', 'synthroid', 'levoid', 't4'], dosages: ['25 mcg', '50 mcg', '75 mcg', '88 mcg', '100 mcg', '125 mcg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'levothyroxine', guide: { purpose: 'Repõe o hormônio da tireoide.', howToTake: 'Tomar EM JEJUM com água pura e esperar 30–60 min antes do café ou de Cálcio/Ferro/Omeprazol.', watchOut: 'Palpitações, agitação ou suor excessivo (dose alta).' } },
  { name: 'Omeprazol', ingredient: 'omeprazol', aliases: ['losec', 'peprazol'], dosages: ['20 mg', '40 mg'], form: 'cápsula', farmaciaPopular: true, spacingGroup: 'ppi', guide: { purpose: 'Protege o estômago e reduz acidez/refluxo.', howToTake: 'Tomar 30 min antes do café da manhã, inteiro.', watchOut: 'Uso muito prolongado exige acompanhamento médico.' } },
  { name: 'Pantoprazol', ingredient: 'pantoprazol', aliases: ['pantozol', 'tecta'], dosages: ['20 mg', '40 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'ppi', guide: { purpose: 'Reduz acidez do estômago e trata gastrite/refluxo.', howToTake: 'Tomar inteiro antes do café da manhã.', watchOut: 'Não partir ou mastigar o comprimido revestido.' } },
  { name: 'Esomeprazol', ingredient: 'esomeprazol', aliases: ['nexium', 'eso'], dosages: ['20 mg', '40 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'ppi', guide: { purpose: 'Inibe acidez gástrica e refluxo.', howToTake: 'Tomar inteiro antes da refeição.', watchOut: 'Dor abdominal ou diarreia persistente.' } },
  { name: 'Domperidona', ingredient: 'domperidona', aliases: ['motilium', 'peridal'], dosages: ['10 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'gastro', guide: { purpose: 'Alivia má digestão, refluxo e enjoo.', howToTake: 'Tomar 15 a 30 min antes das refeições.', watchOut: 'Palpitações; usar na menor dose/duração necessária em idosos.' } },
  { name: 'Bromoprida', ingredient: 'bromoprida', aliases: ['digesan', 'plamet'], dosages: ['10 mg'], form: 'cápsula', farmaciaPopular: false, spacingGroup: 'gastro', guide: { purpose: 'Combate enjoo e melhora esvaziamento gástrico.', howToTake: 'Tomar antes das refeições.', watchOut: 'Sonolência ou inquietação muscular.' } },
  { name: 'Metoclopramida (Plasil)', ingredient: 'metoclopramida', aliases: ['plasil'], dosages: ['10 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'gastro', guide: { purpose: 'Trata náuseas e vômitos.', howToTake: 'Usar apenas pelo tempo indicado pelo médico.', watchOut: 'Sonolência ou tremores involuntários (evitar uso contínuo em idosos).' } },
  { name: 'Ondansetrona', ingredient: 'ondansetrona', aliases: ['vonau', 'zofran'], dosages: ['4 mg', '8 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'gastro', guide: { purpose: 'Previne e trata enjoos intensos.', howToTake: 'Se for orodispersível, deixar derreter na língua.', watchOut: 'Prisão de ventre ou dor de cabeça leve.' } },
  { name: 'Simeticona', ingredient: 'simeticona', aliases: ['luftal', 'flagass'], dosages: ['40 mg', '125 mg'], form: 'cápsula', farmaciaPopular: true, spacingGroup: 'gastro', guide: { purpose: 'Alivia gases e desconforto abdominal.', howToTake: 'Após refeições ou ao deitar.', watchOut: 'Se a dor abdominal continuar forte, procure avaliação.' } },
  { name: 'Lactulose', ingredient: 'lactulose', aliases: ['lactulona', 'farlac'], dosages: ['15 ml'], form: 'xarope', farmaciaPopular: false, spacingGroup: 'gastro', guide: { purpose: 'Regula o intestino preso de forma suave.', howToTake: 'Tomar de preferência no mesmo horário; beber bastante água.', watchOut: 'Gases no início ou diarreia (reduzir dose com médico).' } },
  { name: 'Dipirona Sódica', ingredient: 'dipirona', aliases: ['novalgina', 'anador', 'lisador', 'maxalgina'], dosages: ['500 mg', '1 g', '30 gotas'], form: 'comprimido', farmaciaPopular: true, spacingGroup: 'pain', guide: { purpose: 'Alivia dor e febre.', howToTake: 'Tomar com água; conferir se o paciente não é alérgico.', watchOut: 'Reação alérgica na pele ou queda de pressão.' } },
  { name: 'Paracetamol', ingredient: 'paracetamol', aliases: ['tylenol', 'doricin'], dosages: ['500 mg', '750 mg'], form: 'comprimido', farmaciaPopular: true, spacingGroup: 'pain', guide: { purpose: 'Analgesia e controle de febre.', howToTake: 'Não ultrapassar a dose diária; cuidado para não somar com antigripais que já têm paracetamol.', watchOut: 'Evitar álcool; atenção a doenças no fígado.' } },
  { name: 'Ibuprofeno', ingredient: 'ibuprofeno', aliases: ['advil', 'alivium', 'buscofem'], dosages: ['400 mg', '600 mg'], form: 'comprimido', farmaciaPopular: true, spacingGroup: 'nsaid', guide: { purpose: 'Anti-inflamatório para dores e febre.', howToTake: 'Tomar após alimentação; idosos e hipertensos devem usar só com aval médico.', watchOut: 'Dor no estômago, aumento da pressão ou alteração renal.' } },
  { name: 'Nimesulida', ingredient: 'nimesulida', aliases: ['nisulid', 'scaflogin'], dosages: ['100 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'nsaid', guide: { purpose: 'Anti-inflamatório de curto prazo.', howToTake: 'Usar após refeição pelo menor tempo possível.', watchOut: 'Dor gástrica ou urina escura.' } },
  { name: 'Diclofenaco Sódico', ingredient: 'diclofenaco', aliases: ['voltaren', 'cataflam'], dosages: ['50 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'nsaid', guide: { purpose: 'Anti-inflamatório para dor muscular/articular.', howToTake: 'Sempre após refeição; evitar uso prolongado em idosos.', watchOut: 'Gastrite, pressão alta ou inchaço.' } },
  { name: 'Cetoprofeno', ingredient: 'cetoprofeno', aliases: ['profenid', 'artrosil'], dosages: ['100 mg', '150 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'nsaid', guide: { purpose: 'Anti-inflamatório e analgésico.', howToTake: 'Tomar com comida ou leite.', watchOut: 'Azia ou dor estomacal.' } },
  { name: 'Tramadol', ingredient: 'tramadol', aliases: ['tramal'], dosages: ['50 mg', '100 mg'], form: 'cápsula', farmaciaPopular: false, spacingGroup: 'cns', guide: { purpose: 'Analgésico forte para dor moderada a intensa.', howToTake: 'Seguir exatamente os intervalos; não misturar com álcool ou calmantes.', watchOut: 'Tontura, risco de queda em idosos, enjoo e prisão de ventre.' } },
  { name: 'Ciclobenzaprina', ingredient: 'ciclobenzaprina', aliases: ['miosan', 'musculare'], dosages: ['5 mg', '10 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'cns', guide: { purpose: 'Relaxante muscular para contraturas.', howToTake: 'Preferir à noite pois dá bastante sono.', watchOut: 'Sonolência, boca seca e tontura (cuidado ao levantar à noite).' } },
  { name: 'Amoxicilina', ingredient: 'amoxicilina', aliases: ['amoxil'], dosages: ['500 mg', '875 mg'], form: 'cápsula', farmaciaPopular: false, spacingGroup: 'antibiotic', guide: { purpose: 'Antibiótico para infecções bacterianas.', howToTake: 'Tomar até o último dia mesmo após melhora dos sintomas.', watchOut: 'Diarreia ou alergia (manchas vermelhas/coceira).' } },
  { name: 'Amoxicilina + Clavulanato', ingredient: 'amoxicilina clavulanato', aliases: ['clavulin', 'sigma clav'], dosages: ['875/125 mg', '500/125 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'antibiotic', guide: { purpose: 'Antibiótico de amplo espectro.', howToTake: 'Tomar no início de uma refeição para proteger o estômago e respeitar o intervalo.', watchOut: 'Diarreia intensa ou placas na pele.' } },
  { name: 'Azitromicina', ingredient: 'azitromicina', aliases: ['astro', 'zitromax'], dosages: ['500 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'antibiotic', guide: { purpose: 'Antibiótico geralmente de 3 a 5 dias.', howToTake: 'Tomar 1x ao dia sempre na mesma hora.', watchOut: 'Enjoo ou cólica abdominal leve.' } },
  { name: 'Cefalexina', ingredient: 'cefalexina', aliases: ['keflex'], dosages: ['500 mg'], form: 'cápsula', farmaciaPopular: false, spacingGroup: 'antibiotic', guide: { purpose: 'Antibiótico para infecções de pele e urinárias.', howToTake: 'Respeitar os horários (ex.: 6/6h ou 8/8h) até completar os dias.', watchOut: 'Alergia cruzada em quem tem alergia grave a penicilina.' } },
  { name: 'Ciprofloxacino', ingredient: 'ciprofloxacino', aliases: ['cipro'], dosages: ['500 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'fluoroquinolone', guide: { purpose: 'Antibiótico para infecções urinárias e outras.', howToTake: 'Tomar longe de leite, cálcio, ferro e antiácidos (espaço de 2h–4h). Beber muita água.', watchOut: 'Dor nos tendões (Aquiles) ou tontura em idosos.' } },
  { name: 'Levofloxacino', ingredient: 'levofloxacino', aliases: ['tavanic', 'leva'], dosages: ['500 mg', '750 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'fluoroquinolone', guide: { purpose: 'Antibiótico respiratório e urinário.', howToTake: 'Manter 2h longe de cálcio, ferro ou antiácidos.', watchOut: 'Dor em tendões, alteração de glicemia ou confusão em idosos.' } },
  { name: 'Sulfametoxazol + Trimetoprima', ingredient: 'sulfametoxazol trimetoprima', aliases: ['bactrim'], dosages: ['800/160 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'antibiotic', guide: { purpose: 'Antibiótico combinado.', howToTake: 'Tomar com bastante água e após refeição.', watchOut: 'Alergia à sulfa (coceira/manchas).' } },
  { name: 'Nitrofurantoína', ingredient: 'nitrofurantoina', aliases: ['macrodantina'], dosages: ['100 mg'], form: 'cápsula', farmaciaPopular: false, spacingGroup: 'antibiotic', guide: { purpose: 'Antibiótico específico para infecção urinária.', howToTake: 'Tomar junto com alimentos para melhorar absorção e evitar enjoo.', watchOut: 'Pode deixar a urina amarela forte/escura (normal).' } },
  { name: 'Prednisona', ingredient: 'prednisona', aliases: ['meticorten'], dosages: ['5 mg', '20 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'corticoid', guide: { purpose: 'Corticoide anti-inflamatório e imunomodulador.', howToTake: 'Preferir pela manhã após o café; se for uso prolongado, nunca parar sem desmame.', watchOut: 'Sobe a glicemia e a pressão; pode causar insônia se tomado à noite.' } },
  { name: 'Prednisolona', ingredient: 'prednisolona', aliases: ['predsim', 'prelone'], dosages: ['3 mg/ml', '20 mg'], form: 'solução', farmaciaPopular: false, spacingGroup: 'corticoid', guide: { purpose: 'Corticoide anti-inflamatório.', howToTake: 'Tomar pela manhã com alimento.', watchOut: 'Elevação de glicose/pressão ou dor de estômago.' } },
  { name: 'Dexametasona', ingredient: 'dexametasona', aliases: ['decadron'], dosages: ['4 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'corticoid', guide: { purpose: 'Corticoide potente anti-inflamatório.', howToTake: 'Preferir pela manhã após alimentação.', watchOut: 'Insônia, aumento da glicemia e retenção de líquido.' } },
  { name: 'Loratadina', ingredient: 'loratadina', aliases: ['claritin'], dosages: ['10 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'allergy', guide: { purpose: 'Antialérgico que normalmente não dá sono.', howToTake: 'Tomar 1x ao dia.', watchOut: 'Sonolência leve em pessoas sensíveis.' } },
  { name: 'Desloratadina', ingredient: 'desloratadina', aliases: ['desalex'], dosages: ['5 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'allergy', guide: { purpose: 'Antialérgico para rinite e urticária.', howToTake: 'Tomar 1x ao dia, com ou sem alimentos.', watchOut: 'Boca seca ou cansaço leve.' } },
  { name: 'Fexofenadina', ingredient: 'fexofenadina', aliases: ['allegra'], dosages: ['120 mg', '180 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'allergy', guide: { purpose: 'Antialérgico sem sedação.', howToTake: 'Tomar com água (evitar suco de laranja/maçã junto).', watchOut: 'Dor de cabeça leve.' } },
  { name: 'Salbutamol', ingredient: 'salbutamol', aliases: ['aerolin'], dosages: ['100 mcg (2 jatos)'], form: 'inalador', farmaciaPopular: true, spacingGroup: 'inhaler', guide: { purpose: 'Broncodilatador de alívio rápido para falta de ar/chiado.', howToTake: 'Agitar bem antes de usar; usar espaçador se indicado.', watchOut: 'Tremor leve ou coração acelerado; se precisar toda hora, procure médico.' } },
  { name: 'Budesonida', ingredient: 'budesonida', aliases: ['busonid', 'pulmicort'], dosages: ['200 mcg', '400 mcg'], form: 'inalador', farmaciaPopular: true, spacingGroup: 'inhaler', guide: { purpose: 'Corticoide inalatório de controle diário (prevenção de crises).', howToTake: 'Enxaguar bem a boca com água após usar e cuspir para evitar sapinho.', watchOut: 'Rouquidão ou placas brancas na boca se não enxaguar.' } },
  { name: 'Formoterol + Budesonida', ingredient: 'formoterol budesonida', aliases: ['alenia', 'symbicort', 'foraseq'], dosages: ['12/400 mcg'], form: 'inalador', farmaciaPopular: true, spacingGroup: 'inhaler', guide: { purpose: 'Controle contínuo de asma e DPOC.', howToTake: 'Usar nos horários fixos e enxaguar a boca com água após inalar.', watchOut: 'Não substitui orientação de crise; atenção a tremores.' } },
  { name: 'Sertralina', ingredient: 'sertralina', aliases: ['zoloft', 'tolrest'], dosages: ['25 mg', '50 mg', '100 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'cns', guide: { purpose: 'Trata depressão, ansiedade e pânico.', howToTake: 'Tomar sempre no mesmo horário (manhã ou noite); efeito pleno leva 2–4 semanas.', watchOut: 'Não parar de repente; atenção a enjoo inicial ou tontura.' } },
  { name: 'Fluoxetina', ingredient: 'fluoxetina', aliases: ['prozac', 'daforin'], dosages: ['20 mg'], form: 'cápsula', farmaciaPopular: false, spacingGroup: 'cns', guide: { purpose: 'Antidepressivo de longa ação.', howToTake: 'Preferir pela manhã para não atrapalhar o sono.', watchOut: 'Agitação inicial ou perda de apetite.' } },
  { name: 'Escitalopram', ingredient: 'escitalopram', aliases: ['lexapro', 'exodus'], dosages: ['10 mg', '15 mg', '20 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'cns', guide: { purpose: 'Controla ansiedade e depressão.', howToTake: 'Tomar 1x ao dia no mesmo horário.', watchOut: 'Tontura ou sonolência no início.' } },
  { name: 'Citalopram', ingredient: 'citalopram', aliases: ['cipramil', 'procimax'], dosages: ['20 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'cns', guide: { purpose: 'Antidepressivo e ansiolítico.', howToTake: '1x ao dia, com ou sem comida.', watchOut: 'Em idosos a dose máxima costuma ser 20 mg.' } },
  { name: 'Venlafaxina', ingredient: 'venlafaxina', aliases: ['efexor', 'venlift'], dosages: ['75 mg', '150 mg'], form: 'cápsula', farmaciaPopular: false, spacingGroup: 'cns', guide: { purpose: 'Trata depressão e ansiedade generalizada.', howToTake: 'Tomar junto com alimento no mesmo horário; nunca falhar/parar abruptamente.', watchOut: 'Pode elevar pressão arterial em doses maiores.' } },
  { name: 'Duloxetina', ingredient: 'duloxetina', aliases: ['cymbalta', 'velija'], dosages: ['30 mg', '60 mg'], form: 'cápsula', farmaciaPopular: false, spacingGroup: 'cns', guide: { purpose: 'Trata depressão, ansiedade e dor neuropática/fibromialgia.', howToTake: 'Engolir a cápsula inteira com água.', watchOut: 'Boca seca, tontura ou constipação.' } },
  { name: 'Amitriptilina', ingredient: 'amitriptilina', aliases: ['tryptanol', 'amytril'], dosages: ['25 mg', '75 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'cns', guide: { purpose: 'Usada para dor crônica, enxaqueca e depressão.', howToTake: 'Tomar à noite pois causa sono.', watchOut: 'Boca seca, prisão de ventre, tontura e risco de queda em idosos.' } },
  { name: 'Trazodona', ingredient: 'trazodona', aliases: ['donaren'], dosages: ['50 mg', '100 mg', '150 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'cns', guide: { purpose: 'Auxilia no sono e no humor.', howToTake: 'Tomar à noite logo após um lanche para reduzir tontura.', watchOut: 'Sonolência intensa e queda de pressão ao levantar.' } },
  { name: 'Quetiapina', ingredient: 'quetiapina', aliases: ['seroquel', 'queropax'], dosages: ['25 mg', '100 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'cns', guide: { purpose: 'Trata distúrbios do humor, agitação e sono.', howToTake: 'Seguir o horário exato (em doses noturnas, cuidado ao levantar de madrugada).', watchOut: 'Sonolência, queda de pressão e ganho de peso.' } },
  { name: 'Clonazepam (Rivotril)', ingredient: 'clonazepam', aliases: ['rivotril'], dosages: ['0,5 mg', '2 mg', '5 gotas'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'benzo', guide: { purpose: 'Calmante/anticonvulsivante controlado.', howToTake: 'Nunca misturar com álcool; não parar bruscamente.', watchOut: 'Sonolência, perda de equilíbrio e risco de quedas em idosos.' } },
  { name: 'Alprazolam', ingredient: 'alprazolam', aliases: ['frontal', 'apraz'], dosages: ['0,25 mg', '0,5 mg', '1 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'benzo', guide: { purpose: 'Ansiolítico de ação rápida.', howToTake: 'Usar estritamente conforme receita controlada.', watchOut: 'Sonolência, falhas de memória e risco de queda.' } },
  { name: 'Diazepam', ingredient: 'diazepam', aliases: ['valium'], dosages: ['5 mg', '10 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'benzo', guide: { purpose: 'Calmante e relaxante muscular.', howToTake: 'Evitar álcool e direção.', watchOut: 'Efeito prolongado em idosos com risco de sonolência e quedas.' } },
  { name: 'Zolpidem', ingredient: 'zolpidem', aliases: ['stilnox', 'patz'], dosages: ['5 mg', '10 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'benzo', guide: { purpose: 'Indutor de sono de curto prazo.', howToTake: 'Tomar SOMENTE já deitado na cama com 7–8h disponíveis para dormir.', watchOut: 'Sonambulismo, confusão noturna e risco de queda.' } },
  { name: 'Donepezila', ingredient: 'donepezila', aliases: ['eranz', 'donila'], dosages: ['5 mg', '10 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'neuro', guide: { purpose: 'Auxilia memória e cognição (Alzheimer).', howToTake: 'Tomar 1x ao dia à noite antes de dormir.', watchOut: 'Náusea, diarreia, sonhos vívidos ou pulso lento.' } },
  { name: 'Memantina', ingredient: 'memantina', aliases: ['ebix', 'alzia'], dosages: ['10 mg', '20 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'neuro', guide: { purpose: 'Proteção neuronal em quadros de demência.', howToTake: 'Tomar no mesmo horário todos os dias.', watchOut: 'Tontura ou dor de cabeça leve.' } },
  { name: 'Levodopa + Benserazida (Prolopa)', ingredient: 'levodopa benserazida', aliases: ['prolopa'], dosages: ['100/25 mg', '200/50 mg'], form: 'comprimido', farmaciaPopular: true, spacingGroup: 'parkinson', guide: { purpose: 'Controle dos sintomas motores do Parkinson.', howToTake: 'Tomar 30 min antes ou 1h após refeições ricas em proteína; horários rigorosos.', watchOut: 'Tontura ao levantar ou movimentos involuntários.' } },
  { name: 'Pregabalina', ingredient: 'pregabalina', aliases: ['lyrica', 'prebictal'], dosages: ['75 mg', '150 mg'], form: 'cápsula', farmaciaPopular: false, spacingGroup: 'cns', guide: { purpose: 'Dor neuropática, ansiedade e epilepsia.', howToTake: 'Não suspender bruscamente.', watchOut: 'Tontura, sonolência e inchaço nas pernas.' } },
  { name: 'Gabapentina', ingredient: 'gabapentina', aliases: ['neurontin'], dosages: ['300 mg', '400 mg'], form: 'cápsula', farmaciaPopular: false, spacingGroup: 'cns', guide: { purpose: 'Dor nos nervos e convulsões.', howToTake: 'Manter intervalo regular entre doses; longe 2h de antiácidos.', watchOut: 'Sonolência e desequilíbrio.' } },
  { name: 'Carbamazepina', ingredient: 'carbamazepina', aliases: ['tegretol'], dosages: ['200 mg', '400 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'cns', guide: { purpose: 'Controle de crises convulsivas e dor do trigêmeo.', howToTake: 'Tomar com alimento; nunca faltar dose.', watchOut: 'Tontura, visão dupla ou manchas na pele.' } },
  { name: 'Alendronato de Sódio', ingredient: 'alendronato', aliases: ['fosamax', 'osteoform'], dosages: ['70 mg'], form: 'comprimido', farmaciaPopular: true, spacingGroup: 'bisphosphonate', guide: { purpose: 'Fortalece os ossos contra osteoporose.', howToTake: '1x por semana EM JEJUM com um copo cheio de água pura; NÃO DEITAR por 30 min nem tomar café/cálcio antes disso.', watchOut: 'Dor ao engolir ou queimação forte no esôfago.' } },
  { name: 'Carbonato de Cálcio + Vitamina D', ingredient: 'calcio vitamina d', aliases: ['os-cal', 'caltrate', 'calcio'], dosages: ['500 mg + 400 UI'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'calcium', guide: { purpose: 'Suplementação para saúde óssea.', howToTake: 'Tomar após refeição e longe pelo menos 2h de Ferro e 4h de Levotiroxina.', watchOut: 'Prisão de ventre.' } },
  { name: 'Vitamina D3 (Colecalciferol)', ingredient: 'vitamina d3', aliases: ['addera', 'depura'], dosages: ['1000 UI', '2000 UI', '7000 UI'], form: 'cápsula', farmaciaPopular: false, spacingGroup: 'vitamin', guide: { purpose: 'Auxilia absorção de cálcio e imunidade.', howToTake: 'Melhor absorvida junto a uma refeição principal.', watchOut: 'Evitar megadoses sem exame de sangue.' } },
  { name: 'Vitamina B12 (Cianocobalamina)', ingredient: 'vitamina b12', aliases: ['citoneurin', 'mecobalamina'], dosages: ['1000 mcg', '5000 mcg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'vitamin', guide: { purpose: 'Previne anemia e protege os nervos.', howToTake: 'Seguir frequência indicada pelo médico.', watchOut: 'Poucos efeitos adversos.' } },
  { name: 'Sulfato Ferroso', ingredient: 'sulfato ferroso', aliases: ['combiron', 'noripurum', 'ferro'], dosages: ['40 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'iron', guide: { purpose: 'Trata e previne anemia por falta de ferro.', howToTake: 'Tomar longe 2h de Cálcio, leite, café e 4h de Levotiroxina; suco cítrico ajuda a absorver.', watchOut: 'Fezes escurecidas (normal) ou prisão de ventre/dor gástrica.' } },
  { name: 'Ácido Fólico', ingredient: 'acido folico', aliases: ['endofolin'], dosages: ['5 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'vitamin', guide: { purpose: 'Suplementação hematológica.', howToTake: '1x ao dia com água.', watchOut: 'Raramente causa efeitos colaterais.' } },
  { name: 'Alopurinol', ingredient: 'alopurinol', aliases: ['zyloric'], dosages: ['100 mg', '300 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'metabolic', guide: { purpose: 'Previne crises de gota baixando o ácido úrico.', howToTake: 'Tomar após refeição e beber bastante água.', watchOut: 'Suspender e avisar o médico se surgir erupção/alergia na pele.' } },
  { name: 'Tansulosina', ingredient: 'tansulosina', aliases: ['secotex', 'omnic'], dosages: ['0,4 mg'], form: 'cápsula', farmaciaPopular: false, spacingGroup: 'urology', guide: { purpose: 'Facilita o fluxo urinário na hiperplasia prostática.', howToTake: 'Tomar inteiro 30 min após o café da manhã.', watchOut: 'Tontura ao levantar rapidamente.' } },
  { name: 'Finasterida', ingredient: 'finasterida', aliases: ['proscar', 'finalop'], dosages: ['5 mg'], form: 'comprimido', farmaciaPopular: false, spacingGroup: 'urology', guide: { purpose: 'Reduz o volume da próstata.', howToTake: 'Tomar 1x ao dia no mesmo horário.', watchOut: 'Mulheres grávidas não devem manusear comprimidos quebrados.' } },
  { name: 'Latanoprosta (Colírio)', ingredient: 'latanoprosta', aliases: ['xalatan'], dosages: ['1 gota'], form: 'gotas', farmaciaPopular: false, spacingGroup: 'eye', guide: { purpose: 'Reduz a pressão ocular no glaucoma.', howToTake: 'Aplicar 1 gota à noite no olho afetado e pressionar o canto interno por 1 min.', watchOut: 'Pode escurecer cílios/íris gradualmente.' } },
  { name: 'Timolol (Colírio)', ingredient: 'timolol', aliases: ['timoptol'], dosages: ['1 gota'], form: 'gotas', farmaciaPopular: true, spacingGroup: 'eye', guide: { purpose: 'Colírio para controle do glaucoma.', howToTake: '1 gota nos horários prescritos; esperar 5–10 min entre colírios diferentes.', watchOut: 'Pressionar o canto do olho após pingar reduz absorção sistêmica.' } },
]

export const MEDICAL_ABBREVIATIONS = [
  { abbr: 'VO', meaning: 'Via oral (engolir pela boca)' },
  { abbr: 'SL', meaning: 'Sublingual (embaixo da língua)' },
  { abbr: 'cp / comp / cpr', meaning: 'Comprimido(s)' },
  { abbr: 'caps', meaning: 'Cápsula(s)' },
  { abbr: 'gts', meaning: 'Gotas' },
  { abbr: '12/12h', meaning: 'A cada 12 horas (2x ao dia — ex.: 08:00 e 20:00)' },
  { abbr: '8/8h', meaning: 'A cada 8 horas (3x ao dia — ex.: 08:00, 16:00 e 00:00)' },
  { abbr: '6/6h', meaning: 'A cada 6 horas (4x ao dia)' },
  { abbr: '24/24h / 1x/d', meaning: 'Uma vez ao dia' },
  { abbr: 'ACM', meaning: 'A critério médico' },
  { abbr: 'SOS / SN', meaning: 'Se necessário (em caso de dor, febre etc.)' },
  { abbr: 'Jej / em jejum', meaning: 'Tomar em jejum (antes do café da manhã)' },
  { abbr: 'Após ref', meaning: 'Tomar após a refeição (com alimento)' },
  { abbr: 'Uso contínuo', meaning: 'Tomar diariamente sem data de término' },
]

export const normMedText = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

function levenshtein(a, b) {
  const m = a.length, n = b.length
  if (!m) return n
  if (!n) return m
  const dp = Array.from({ length: m + 1 }, (_, i) => [i])
  for (let j = 1; j <= n; j++) dp[0][j] = j
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
  }
  return dp[m][n]
}

export function findMedicationInfo(name) {
  const q = normMedText(name)
  if (!q) return null
  for (const med of BRAZILIAN_MEDICATIONS) {
    const ing = normMedText(med.ingredient)
    const first = normMedText(med.name).split(' ')[0]
    if (q.includes(ing) || q.includes(first)) return med
    if (med.aliases?.some((a) => q.includes(normMedText(a)))) return med
  }
  return null
}

export function suggestMedicationMatches(query, limit = 5) {
  const q = normMedText(query)
  if (!q || q.length < 2) return []
  const qWords = q.split(' ').filter((w) => w.length >= 2 && !/^\d+(mg|mcg|g|ml|ui)?$/.test(w))
  const token = qWords[0] || q

  const scored = BRAZILIAN_MEDICATIONS.map((med) => {
    const target = normMedText(med.name)
    const firstWord = target.split(' ')[0]
    const aliasHit = med.aliases?.some((a) => normMedText(a).startsWith(token) || q.includes(normMedText(a)))
    let score = 0
    if (aliasHit) score += 110
    if (target.includes(token)) score += 90
    if (firstWord.startsWith(token)) score += 100
    const dist = levenshtein(token, firstWord.slice(0, Math.max(token.length, firstWord.length)))
    const maxLen = Math.max(token.length, firstWord.length)
    const ratio = 1 - dist / maxLen
    score += Math.round(ratio * 80)
    const phonetic = (x) => x.replace(/z/g, 's').replace(/ph/g, 'f').replace(/y/g, 'i').replace(/th/g, 't').replace(/(.)\1+/g, '$1')
    if (phonetic(firstWord).startsWith(phonetic(token))) score += 45
    return { med, score }
  })

  return scored
    .filter((x) => x.score >= 55)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.med)
}

export function decodePrescriptionLineOffline(rawLine) {
  const line = String(rawLine || '').trim()
  if (!line) return null
  const low = normMedText(line)

  const concMatch = line.match(/(\d+(?:[.,]\d+)?\s*(?:mg|mcg|g|ml|ui))/i)
  const conc = concMatch ? concMatch[1].replace(/\s+/g, ' ') : ''

  const matches = suggestMedicationMatches(line, 3)
  const bestMed = matches[0]
  const name = bestMed
    ? `${bestMed.name}${conc ? ` ${conc}` : bestMed.dosages[0] ? ` ${bestMed.dosages[0]}` : ''}`
    : line.split(/[-–,:;]/)[0].trim()

  let form = bestMed?.form || 'comprimido'
  if (/\b(gts|gotas)\b/.test(low)) form = 'gotas'
  else if (/\b(caps|capsula|capsulas)\b/.test(low)) form = 'cápsula'
  else if (/\b(xarope|xpe)\b/.test(low)) form = 'xarope'
  else if (/\b(pomada|creme|gel)\b/.test(low)) form = 'pomada/creme'
  else if (/\b(jato|jatos|spray|inalador)\b/.test(low)) form = 'inalador'
  else if (/\b(inj|injecao|ui|ampola)\b/.test(low)) form = 'injeção'

  const doseNumMatch = line.match(/(\d+(?:[.,]\d+)?)\s*(?:cp|comp|cpr|comprimido|caps|capsula|gt|gts|gota|gotas|ml|jato|jatos)\b/i)
  const dosage = doseNumMatch ? `${doseNumMatch[1]} ${form}` : `1 ${form}`

  const as_needed = /\b(sos|sn|se necessario|acm|se dor|se febre)\b/.test(low)
  let frequency_hours = 0
  let times = []

  if (!as_needed) {
    if (/\b(?:24\s*24\s*h?|24\s*em\s*24\s*h?|1\s*x\s*(?:ao\s*)?d(?:ia)?|uma vez ao dia)\b/.test(low)) {
      frequency_hours = 24
      times = ['08:00']
    } else if (/\b(?:12\s*12\s*h?|12\s*em\s*12\s*h?|2\s*x\s*(?:ao\s*)?d(?:ia)?|duas vezes)\b/.test(low)) {
      frequency_hours = 12
      times = ['08:00', '20:00']
    } else if (/\b(?:8\s*8\s*h?|8\s*em\s*8\s*h?|3\s*x\s*(?:ao\s*)?d(?:ia)?|tres vezes)\b/.test(low)) {
      frequency_hours = 8
      times = ['08:00', '16:00', '00:00']
    } else if (/\b(?:6\s*6\s*h?|6\s*em\s*6\s*h?|4\s*x\s*(?:ao\s*)?d(?:ia)?|quatro vezes)\b/.test(low)) {
      frequency_hours = 6
      times = ['06:00', '12:00', '18:00', '00:00']
    } else {
      if (/\b(manha|cafe|jejum|jej)\b/.test(low)) times.push('08:00')
      if (/\b(almoco|meio dia)\b/.test(low)) times.push('12:00')
      if (/\b(tarde)\b/.test(low)) times.push('16:00')
      if (/\b(jantar|janta)\b/.test(low)) times.push('20:00')
      if (/\b(noite|deitar|dormir)\b/.test(low)) times.push('22:00')
      if (!times.length) times = ['08:00']
    }
  }

  const durationMatch = line.match(/(?:por|durante)\s*(\d+)\s*dias?/i) || line.match(/(\d+)\s*d(?:ias?)?\b/i)
  const duration_days = durationMatch ? Number(durationMatch[1]) : 0

  const with_food = /\b(apos ref|refeicao|alimento|cafe|almoco|jantar|comida)\b/.test(low) && !/\bjejum|jej\b/.test(low)
  const notesParts = []
  if (/\bjejum|jej\b/.test(low)) notesParts.push('Tomar em jejum')
  if (/\bvo\b/.test(low)) notesParts.push('Via oral')
  if (/\bsl\b/.test(low)) notesParts.push('Via sublingual')
  if (/\bcontinuo\b/.test(low)) notesParts.push('Uso contínuo')

  return {
    name,
    dosage,
    form,
    frequency_hours,
    times: [...new Set(times)].sort(),
    duration_days,
    instructions: notesParts.join(' · ') || line,
    with_food,
    as_needed,
    raw_text: line,
    confidence: bestMed ? 'media' : 'baixa',
    alternatives: matches.slice(1).map((m) => `${m.name}${conc ? ` ${conc}` : m.dosages[0] ? ` ${m.dosages[0]}` : ''}`),
  }
}
