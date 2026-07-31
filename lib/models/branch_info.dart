class BranchInfo {
  final String id;
  final String name;
  final String accessCode;
  final String chatId;
  final String telegramToken;
  final double price;
  final int standardMinutes;
  final int manualAdjustment;

  BranchInfo({
    required this.id,
    required this.name,
    required this.accessCode,
    required this.chatId,
    required this.telegramToken,
    required this.price,
    required this.standardMinutes,
    required this.manualAdjustment,
  });

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'accessCode': accessCode,
        'chatId': chatId,
        'telegramToken': telegramToken,
        'price': price,
        'standardMinutes': standardMinutes,
        'manualAdjustment': manualAdjustment,
      };

  factory BranchInfo.fromJson(Map<String, dynamic> json) => BranchInfo(
        id: json['id'] ?? '',
        name: json['name'] ?? '',
        accessCode: json['accessCode'] ?? '',
        chatId: json['chatId'] ?? '',
        telegramToken: json['telegramToken'] ?? '',
        price: (json['price'] ?? 120).toDouble(),
        standardMinutes: json['standardMinutes'] ?? 10,
        manualAdjustment: json['manualAdjustment'] ?? 0,
      );
}
