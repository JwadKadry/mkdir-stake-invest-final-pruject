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
  const isFullyFunded = fundingProgress >= 100;

  return {
    price,
    investedAmount,
    displayedInvestedAmount,
    fundingProgress,
    remainingAmount,
    isFullyFunded,
  };
}
