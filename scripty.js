// ----- GLOBAL CENTRAL DATA STATE -----
let state = {
  slaSeconds: 4 * 3600,
  baseCost: 2190, 
  freightCost: 18400,
  suframaTax: 600,
  currentBpmStep: 2, 
  selectedRouteProfile: 'comercial',
  reverseStep: 1,
  pinGenerated: false,
  sensorAnomaly: false
};

// ----- CORE TIMELINE OPERATIONS -----
const logBox = document.getElementById('timelineLog');
function writeLog(text, type = 'normal') {
  const now = new Date();
  const timeStr = now.toLocaleTimeString('pt-BR');
  const line = document.createElement('div');
  line.className = `log-line ${type}`;
  line.innerHTML = `[${timeStr}] <b>LOGISYNC_SYSTEM:</b> ${text}`;
  logBox.appendChild(line);
  logBox.scrollTop = logBox.scrollHeight;
}

// ----- TAB SWITCH ENGINE -----
function switchTab(tabId) {
  document.querySelectorAll('.nav-tab').forEach(btn => btn.classList.remove('active'));
  document.querySelectorAll('.page-content').forEach(page => page.classList.remove('active'));
  
  const eventTargetBtn = Array.from(document.querySelectorAll('.nav-tab')).find(btn => btn.innerText.toLowerCase().includes(tabId.substring(0,3)));
  if(eventTargetBtn) eventTargetBtn.classList.add('active');
  
  document.getElementById(`tab-${tabId}`).classList.add('active');
  writeLog(`Aba de navegação alterada para [${tabId.toUpperCase()}]`, 'success');
}

// ----- CLOCK MECHANICS -----
function runClock(){
  const d = new Date();
  document.getElementById('clockDate').innerText = d.toLocaleDateString('pt-BR');
  document.getElementById('clockTime').innerText = d.toLocaleTimeString('pt-BR');
}
setInterval(runClock, 1000); runClock();

// ----- SLA COUNTDOWN -----
function formatHMS(seconds) {
  const h = String(Math.floor(seconds / 3600)).padStart(2, '0');
  const m = String(Math.floor((seconds % 3600) / 60)).padStart(2, '0');
  const s = String(seconds % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

setInterval(() => {
  if (state.slaSeconds > 0) {
    state.slaSeconds--;
    const formatted = formatHMS(state.slaSeconds);
    document.getElementById('dashCountdown').innerText = formatted;
    document.getElementById('footerSla').innerText = formatted;
    updateRiskFactor();
  }
}, 1000);

function updateRiskFactor() {
  let pct = 35;
  if(state.selectedRouteProfile === 'terrestre') pct += 30;
  if(state.selectedRouteProfile === 'charter') pct -= 20;
  if(state.sensorAnomaly) pct += 25;
  
  pct = Math.max(5, Math.min(98, pct));
  
  document.getElementById('riskFill').style.width = pct + '%';
  document.getElementById('riskPercent').innerText = pct + '%';
  
  const riskLabel = document.getElementById('footerRisk');
  if(pct < 30) { riskLabel.innerText = 'BAIXO'; riskLabel.style.color = 'var(--verde)'; }
  else if(pct < 65) { riskLabel.innerText = 'MÉDIO'; riskLabel.style.color = 'var(--amarelo)'; }
  else { riskLabel.innerText = 'ALTO'; riskLabel.style.color = 'var(--vermelho)'; }
}

// ----- CORE RECALCULATE COST ENGINE -----
function refreshFinancialState() {
  const runningTotal = state.baseCost + state.freightCost + (state.pinGenerated ? state.suframaTax : 0);
  const formatted = 'R$ ' + runningTotal.toLocaleString('pt-BR');
  document.getElementById('footerCost').innerText = formatted;
}

// ----- INTERACTIVE ROUTE SWITCH ENGINE -----
function setRota(profile) {
  state.selectedRouteProfile = profile;
  document.querySelectorAll('.radio-option').forEach(opt => opt.classList.remove('selected'));
  document.getElementById(`opt-${profile}`).classList.add('selected');
  
  const mLabel = document.getElementById('routeModal');
  const cLabel = document.getElementById('routeCost');
  const eLabel = document.getElementById('routeEta');
  const rLabel = document.getElementById('routeRisk');
  const dLabel = document.getElementById('routeDesc');
  
  if (profile === 'comercial') {
    state.freightCost = 18400;
    mLabel.innerText = "Aéreo Comercial (LATAM Cargo)";
    cLabel.innerText = "R$ 18.400"; eLabel.innerText = "4h 15min"; rLabel.innerText = "MÉDIO"; rLabel.style.color="var(--amarelo)";
    dLabel.innerText = "Rota padrão utilizando malha regular aérea comercial. Risco mitigado por espaço prioritário em pátio.";
    document.getElementById('chk-rota').className = "done";
    document.getElementById('chk-rota').querySelector('.checkbox').className = "checkbox checked";
    document.getElementById('chk-rota').querySelector('.checkbox').innerText = "✓";
  } else if (profile === 'charter') {
    state.freightCost = 62000;
    mLabel.innerText = "Aéreo Charter Executivo Dedicado";
    cLabel.innerText = "R$ 62.000"; eLabel.innerText = "3h 10min"; rLabel.innerText = "BAIXO"; rLabel.style.color="var(--verde)";
    dLabel.innerText = "Aeronave fretada exclusiva para transporte do componente. Tempo de resposta mínimo absoluto.";
    document.getElementById('chk-rota').className = "done";
    document.getElementById('chk-rota').querySelector('.checkbox').className = "checkbox checked";
    document.getElementById('chk-rota').querySelector('.checkbox').innerText = "✓";
  } else if (profile === 'terrestre') {
    state.freightCost = 9800;
    mLabel.innerText = "Rodoviário Expresso Emergencial";
    cLabel.innerText = "R$ 9.800"; eLabel.innerText = "38h 40min"; rLabel.innerText = "ALTO CRÍTICO"; rLabel.style.color="var(--vermelho)";
    dLabel.innerText = "ATENÇÃO: A escolha de transporte rodoviário ultrapassa severamente o tempo limite de penalidade da fábrica.";
    document.getElementById('chk-rota').className = "";
    document.getElementById('chk-rota').querySelector('.checkbox').className = "checkbox";
    document.getElementById('chk-rota').querySelector('.checkbox').innerText = "";
  }
  
  writeLog(`Perfil de roteirização alterado ativamente para [${profile.toUpperCase()}]`, 'normal');
  refreshFinancialState();
  updateRiskFactor();
}

// ----- SUFRAMA TAX MANAGER & DANFE UNLOCK -----
function emitirSuframa() {
  if (state.pinGenerated) return;
  state.pinGenerated = true;
  
  const pinNumber = "PIN-2026-" + Math.floor(100000 + Math.random() * 900000);
  document.getElementById('inputPin').value = pinNumber;
  document.getElementById('suframaSuccessBox').style.display = "block";
  document.getElementById('btnGerarDoc').disabled = true;
  
  document.getElementById('danfe-bloqueado').style.display = "none";
  document.getElementById('danfe-liberado').style.display = "block";
  document.getElementById('danfePinText').innerHTML = `NÚMERO DO PIN (Protocolo de Ingresso de Mercadoria Nacional): <b style="font-size:11px; color:#000;">${pinNumber}</b>`;
  
  writeLog(`Documentação e protocolo SUFRAMA emitidos. PIN [${pinNumber}] anexado eletronicamente ao DANFE.`, "success");
  refreshFinancialState();
}

// ----- INTERACTIVE BPMN ETAPAS WORKFLOW -----
function avancarWorkflow() {
  if(state.currentBpmStep >= 5) {
    writeLog("Todas as etapas da cadeia de suprimentos crítica foram efetuadas.", "success");
    return;
  }
  
  state.currentBpmStep++;
  const domSteps = document.getElementById('bpmnFlow').querySelectorAll('.step');
  
  domSteps.forEach((step, idx) => {
    step.classList.remove('done', 'active', 'pending');
    const icon = step.querySelector('.icon');
    const tag = step.querySelector('.tag');
    
    if (idx < state.currentBpmStep) {
      step.classList.add('done'); icon.innerText = "✓"; tag.innerText = "CONCLUÍDO";
    } else if (idx === state.currentBpmStep) {
      step.classList.add('active'); icon.innerText = "⟳"; tag.innerText = "EM ANDAMENTO";
    } else {
      step.classList.add('pending'); icon.innerText = idx + 1; tag.innerText = "PENDENTE";
    }
  });

  if(state.currentBpmStep >= 3) {
    document.getElementById('chk-coleta').className = "done";
    document.getElementById('chk-coleta').querySelector('.checkbox').className = "checkbox checked";
    document.getElementById('chk-coleta').querySelector('.checkbox').innerText = "✓";
  }
  if(state.currentBpmStep >= 5) {
    writeLog("MERCADORIA ENTREGUE NO CHÃO DE FÁBRICA. ALERTA DE SLA CONCLUÍDO.", "success");
  } else {
    writeLog(`Fluxo avançou para a etapa operacional número [${state.currentBpmStep + 1}]`, 'normal');
  }
}

// ----- RESET DO WORKFLOW -----
function resetWorkflow() {
  state.currentBpmStep = 2;
  location.reload(); 
}

// ----- IOT GENERATOR & SENSOR ANOMALY SIMULATOR -----
function updateSensorsTelemetry() {
  if (state.sensorAnomaly) return; 
  
  const baseImpact = (0.4 + Math.random() * 0.4).toFixed(1);
  const baseTemp = (20.5 + Math.random() * 2).toFixed(1);
  const baseHum = Math.floor(40 + Math.random() * 5);
  
  document.getElementById('iotImpact').innerText = `${baseImpact} G`;
  document.getElementById('barImpact').style.width = (baseImpact / 2) * 100 + "%";
  
  document.getElementById('iotTemp').innerText = `${baseTemp} °C`;
  document.getElementById('barTemp').style.width = (baseTemp / 35) * 100 + "%";
  
  document.getElementById('iotHum').innerText = `${baseHum} %`;
  document.getElementById('barHum').style.width = baseHum + "%";
}
setInterval(updateSensorsTelemetry, 3000);

function triggerAnomaly(type) {
  state.sensorAnomaly = true;
  document.getElementById('chk-integ').className = "";
  document.getElementById('chk-integ').querySelector('.checkbox').className = "checkbox";
  document.getElementById('chk-integ').querySelector('.checkbox').innerText = "";
  
  if (type === 'impact') {
    document.getElementById('iotImpact').innerText = "2.4 G - CRÍTICO";
    document.getElementById('iotImpact').className = "value alert";
    document.getElementById('barImpact').style.width = "95%";
    document.getElementById('barImpact').style.background = "var(--vermelho)";
    writeLog("⚠️ ALERTA TELEMÉTRICO: Impacto mecânico acima de 2G detectado no sensor embarcado!", "alert");
  } else if (type === 'temp') {
    document.getElementById('iotTemp').innerText = "31.2 °C - ALTA";
    document.getElementById('iotTemp').className = "value alert";
    document.getElementById('barTemp').style.width = "90%";
    document.getElementById('barTemp').style.background = "var(--vermelho)";
    writeLog("⚠️ ALERTA TELEMÉTRICO: Temperatura da maleta de ativos ultrapassou limites estipulados!", "alert");
  }
  updateRiskFactor();
}

function normalizeSensors() {
  state.sensorAnomaly = false;
  document.getElementById('iotImpact').className = "value ok";
  document.getElementById('iotTemp').className = "value ok";
  document.getElementById('barImpact').style.background = "var(--verde)";
  document.getElementById('barTemp').style.background = "var(--verde)";
  
  document.getElementById('chk-integ').className = "done";
  document.getElementById('chk-integ').querySelector('.checkbox').className = "checkbox checked";
  document.getElementById('chk-integ').querySelector('.checkbox').innerText = "✓";
  
  writeLog("Sinais telemétricos reestabelecidos para faixas operacionais aceitáveis.", "success");
  updateSensorsTelemetry();
  updateRiskFactor();
}

// ----- CLOSED LOOP REVERSE LOGISTICS ENGINE -----
function avancarReversa() {
  if (state.reverseStep >= 4) return;
  state.reverseStep++;
  
  const nodes = document.getElementById('revPipeline').querySelectorAll('.pipe-node');
  if(state.reverseStep === 2) {
    nodes[1].className = "pipe-node active";
    writeLog("Logística reversa iniciada: Coleta do ativo danificado executada no cliente.", "normal");
  } else if (state.reverseStep === 3) {
    nodes[1].className = "pipe-node done";
    nodes[2].className = "pipe-node active";
    writeLog("Ativo em rota consolidada de retorno rodoviário para o polo industrial Manaus.", "normal");
  } else if (state.reverseStep === 4) {
    nodes[2].className = "pipe-node done";
    nodes[3].className = "pipe-node done";
    
    document.getElementById('chk-reversa').className = "done";
    document.getElementById('chk-reversa').querySelector('.checkbox').className = "checkbox checked";
    document.getElementById('chk-reversa').querySelector('.checkbox').innerText = "✓";
    
    writeLog("Peça defeituosa entregue no CD Manaus. Laudo técnico aberto. Ciclo fechado com sucesso.", "success");
  }
}

function resetReversa() {
  state.reverseStep = 1;
  const nodes = document.getElementById('revPipeline').querySelectorAll('.pipe-node');
  nodes[1].className = "pipe-node pending";
  nodes[2].className = "pipe-node pending";
  nodes[3].className = "pipe-node pending";
  writeLog("Fluxo de logística reversa resetado para padrões iniciais.", "normal");
}

// ----- INICIALIZAÇÃO DE LOGS PADRÃO -----
writeLog("Central unificada LogiSync Pro inicializada com sucesso em tempo real.", "success");
writeLog("Ordem urgente carregada. Linha industrial paralisada detectada. Alerta de SLA emitido.", "alert");
setRota('comercial');
normalizeSensors();