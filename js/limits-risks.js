import { BodyModel } from "./body-model.js";

export function initLimits() {
  const model = new BodyModel(document.querySelector("#limits-canvas"), { mode: "limits", rotation: 0.18 });
  const layerButtons = [...document.querySelectorAll("[data-risk-layer]")];
  const hotspots = [...document.querySelectorAll("[data-hotspot]")];
  const detail = document.querySelector("#risk-detail");
  let layer = "physics";
  const copy = {
    physics: {
      lung: ["Pulmões", "O ar cria forte reflexão e sombra acústica, reduzindo leitura confiável."],
      abdomen: ["Abdome", "Gás intestinal embaralha trajetórias, produz lacunas e amplia incerteza local."],
      skull: ["Crânio", "Osso cortical absorve e distorce, limitando a inversão acústica útil."]
    },
    clinical: {
      lung: ["Alucinação anatômica", "Modelos podem preencher zonas pobres com padrões aprendidos, parecendo mais certos do que são."],
      abdomen: ["Incidentalomas", "Mais rastreamento pode revelar achados ambíguos e gerar cascatas clínicas desnecessárias."],
      skull: ["Falsa segurança", "Uma imagem bonita não substitui validação, indicação médica e comparação com modalidades estabelecidas."]
    }
  };

  function updateDetail(region = document.querySelector(".hotspot.active")?.dataset.hotspot || "lung") {
    const [title, text] = copy[layer][region];
    detail.innerHTML = `<strong>${title}</strong><span>${text}</span>`;
  }

  layerButtons.forEach((button) => {
    button.addEventListener("click", () => {
      layer = button.dataset.riskLayer;
      layerButtons.forEach((item) => item.classList.remove("active"));
      button.classList.add("active");
      updateDetail();
    });
  });

  hotspots.forEach((button) => {
    button.addEventListener("click", () => {
      hotspots.forEach((item) => item.classList.remove("active"));
      button.classList.add("active");
      updateDetail(button.dataset.hotspot);
    });
  });

  return model;
}
