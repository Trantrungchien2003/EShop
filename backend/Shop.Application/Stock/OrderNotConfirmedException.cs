namespace Shop.Application.Stock;

public sealed class OrderNotConfirmedException() : Exception("Only confirmed orders can be assigned serials.");
