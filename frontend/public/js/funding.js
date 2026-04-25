export function toFundingNumber(value) {
  const num = Number(value ?? 0);
  return Number.isFinite(num) ? num : 0;
}

export function getPropertyPrice(property) {
  return toFundingNumber(property?.price);
}

export function getInvestedAmount(property) {
  return toFundingNumber(
    property?.investedAmount ??
    property?.totalInvested ??
    property?.fundedAmount ??
    property?.raisedAmount ??
    property?.currentFunding ??
    property?.totalRaised ??
    property?.invested ??
    property?.funded ??
    0
  );
}

export function getDirectFundingPercent(property) {
  return toFundingNumber(
    property?.fundingProgress ??
    property?.fundedPercentage ??
    property?.fundedPercent ??
    property?.progress ??
    property?.fundedRatio ??
    0
  );
}

export function getFundingMetrics(property) {
  const price = getPropertyPrice(property);
  const investedAmount = getInvestedAmount(property);

  const directPercent = getDirectFundingPercent(property);

  const calculatedProgress = price > 0
    ? (investedAmount / price) * 100
    : 0;

  const rawFundingProgress = directPercent > 0
    ? directPercent
    : calculatedProgress;

  const fundingProgress = Math.min(Math.max(rawFundingProgress, 0), 100);

  const displayedInvestedAmount = price > 0
    ? Math.min(Math.max(investedAmount, 0), price)
    : Math.max(investedAmount, 0);

  const remainingAmount = Math.max(price - displayedInvestedAmount, 0);

  const fullyFunded =
    price > 0 &&
    (
      investedAmount >= price ||
      fundingProgress >= 99.99 ||
      property?.isFullyFunded === true
    );

  return {
    price,
    investedAmount,
    displayedInvestedAmount,
    fundingProgress,
    remainingAmount: fullyFunded ? 0 : remainingAmount,
    isFullyFunded: fullyFunded,
  };
}

export function isFullyFunded(property) {
  return getFundingMetrics(property).isFullyFunded;
}
