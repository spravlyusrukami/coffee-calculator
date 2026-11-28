(function () {
  const priceInput = document.getElementById('df-price-usd');
  const rateLabel = document.getElementById('df-rate-label');
  const roastSlider = document.getElementById('df-roast-slider');
  const roastVal = document.getElementById('df-roast-val');
  const weightInput = document.getElementById('df-target-weight');
  const weightSuffix = document.getElementById('df-weight-suffix');
  const unitButtons = document.querySelectorAll('.df-toggle-btn');

  const outWeight = document.getElementById('df-out-weight');
  const outCost = document.getElementById('df-out-cost');

  let currentUnit = 'гр';
  let usdRate = null;

  function updateSliderColor(value) {
    const min = 10;
    const max = 25;
    const progress = Math.max(0, Math.min(1, (value - min) / (max - min)));

    const hue = 30 - progress * 5;
    const saturation = 100 - progress * 15;
    const thumbLightness = 70 - progress * 62;
    const textLightness = 70 - progress * 40;

    const thumbColor = `hsl(${hue}, ${saturation}%, ${thumbLightness}%)`;
    const textColor = `hsl(${hue}, ${saturation}%, ${textLightness}%)`;

    roastSlider.style.setProperty('--thumb-color', thumbColor);
    roastVal.style.color = textColor;

    const fillPercent = progress * 100;

    roastSlider.style.background = `
      linear-gradient(
        to right,
        ${thumbColor} 0%,
        ${thumbColor} ${fillPercent}%,
        var(--df-border) ${fillPercent}%,
        var(--df-border) 100%
      )
    `;
  }

  function formatNumber(value) {
    return value.toLocaleString('ru-RU', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  function calculate() {
    const pricePerKgUsd = parseFloat(priceInput.value) || 0;
    const roastPercent = parseInt(roastSlider.value, 10);

    const rawWeight = weightInput.value.trim().replace(',', '.');
    const targetWeight = parseFloat(rawWeight);

    if (!Number.isFinite(targetWeight) || targetWeight <= 0) {
      outWeight.textContent = `0 ${currentUnit === 'кг' ? 'КГ' : 'ГР'}`;
      outCost.textContent = '0 ₽';
      return;
    }

    const targetWeightGrams = currentUnit === 'кг'
      ? targetWeight * 1000
      : targetWeight;

    const roastCoefficient = 100 / (100 - roastPercent);
    const greenWeightGrams = targetWeightGrams * roastCoefficient;

    let displayWeight;
    let displayUnit;

    if (currentUnit === 'кг') {
      const greenWeightKg = greenWeightGrams / 1000;
      const roundedKg = Math.ceil(greenWeightKg * 100) / 100;

      displayWeight = roundedKg.toLocaleString('ru-RU', {
        maximumFractionDigits: 2
      });
      displayUnit = 'КГ';
    } else {
      const roundedGrams = Math.ceil(greenWeightGrams * 100) / 100;

      displayWeight = roundedGrams.toLocaleString('ru-RU', {
        maximumFractionDigits: 2
      });
      displayUnit = 'ГР';
    }

    outWeight.textContent = `${displayWeight} ${displayUnit}`;

    if (usdRate === null) {
      outCost.textContent = 'Ожидание курса…';
      return;
    }

    const greenWeightKg = greenWeightGrams / 1000;
    const costRub = greenWeightKg * pricePerKgUsd * usdRate;

    outCost.textContent = `${formatNumber(costRub)} ₽`;
  }

  function updateWeightSuffix() {
    weightSuffix.textContent = currentUnit;
  }

  function loadExchangeRate() {
    fetch('https://www.cbr-xml-daily.ru/daily_json.js')
      .then(response => {
        if (!response.ok) {
          throw new Error('HTTP error');
        }

        return response.json();
      })
      .then(data => {
        const usd = data?.Valute?.USD;

        if (!usd?.Value) {
          throw new Error('Invalid API response');
        }

        usdRate = usd.Value / (usd.Nominal || 1);

        rateLabel.textContent = `Курс: ${usdRate.toFixed(2)} ₽`;
        rateLabel.style.color = 'var(--df-text-muted)';

        calculate();
      })
      .catch(() => {
        rateLabel.textContent = 'Курс: Ошибка сети';
        rateLabel.style.color = 'var(--df-accent)';
      });
  }

  roastSlider.addEventListener('input', function () {
    roastVal.textContent = `${this.value}%`;
    updateSliderColor(parseInt(this.value, 10));
    calculate();
  });

  unitButtons.forEach(button => {
    button.addEventListener('click', function () {
      if (this.classList.contains('active')) {
        return;
      }

      unitButtons.forEach(item => item.classList.remove('active'));
      this.classList.add('active');

      currentUnit = this.getAttribute('data-unit');
      weightInput.value = '';

      updateWeightSuffix();
      calculate();
    });
  });

  priceInput.addEventListener('input', calculate);
  weightInput.addEventListener('input', calculate);

  updateSliderColor(parseInt(roastSlider.value, 10));
  updateWeightSuffix();
  calculate();
  loadExchangeRate();
})();
