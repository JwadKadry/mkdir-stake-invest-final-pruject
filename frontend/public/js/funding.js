export function toFundingNumber(value) {
  const num = Number(value || 0);
  return Number.isFinite(num) ? num : 0;
}

export function getPropertyPrice(property) {
  return toFundingNumber(property?.price);
}

export function getInvestedAmount(property) {
  return toFundingNumber(property?.investedAmount ?? property?.totalInvested ?? 0);
}

export function isFullyFunded(property) {
  const price = Number(property?.price || 0);
  const investedAmount = Number(property?.investedAmount || 0);

  return price > 0 && investedAmount >= price;
}

export function getFundingMetrics(property) {
  const price = getPropertyPrice(property);
  const investedAmount = getInvestedAmount(property);
  const displayedInvestedAmount = price > 0
    ? Math.min(Math.max(investedAmount, 0), price)
    : 0;
  const fundingProgress = price > 0
    ? Math.min((displayedInvestedAmount / price) * 100, 100)
    : 0;
  const remainingAmount = Math.max(price - displayedInvestedAmount, 0);
  const fullyFunded = isFullyFunded(property);

  return {
    price,
    investedAmount,
    displayedInvestedAmount,
    fundingProgress,
    remainingAmount,
    isFullyFunded: fullyFunded,
  };
}
