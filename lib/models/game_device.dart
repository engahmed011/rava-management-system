class GameDevice {
  final String id;
  final String name;
  final String? imageUrl;
  final String category;
  final bool active;
  final bool isPaused;
  final bool isStaffMode;
  final String? staffReason;
  final String? staffNotes;
  final int count;
  final int time;
  final int initialMinutes;
  final int? endTime;
  final int lastCountedMinute;

  GameDevice({
    required this.id,
    required this.name,
    this.imageUrl,
    required this.category,
    required this.active,
    required this.isPaused,
    required this.isStaffMode,
    this.staffReason,
    this.staffNotes,
    required this.count,
    required this.time,
    required this.initialMinutes,
    this.endTime,
    required this.lastCountedMinute,
  });

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'imageUrl': imageUrl,
        'category': category,
        'active': active,
        'isPaused': isPaused,
        'isStaffMode': isStaffMode,
        'staffReason': staffReason,
        'staffNotes': staffNotes,
        'count': count,
        'time': time,
        'initialMinutes': initialMinutes,
        'endTime': endTime,
        'lastCountedMinute': lastCountedMinute,
      };

  factory GameDevice.fromJson(Map<String, dynamic> json) => GameDevice(
        id: json['id'] ?? '',
        name: json['name'] ?? '',
        imageUrl: json['imageUrl'],
        category: json['category'] ?? 'General',
        active: json['active'] ?? false,
        isPaused: json['isPaused'] ?? false,
        isStaffMode: json['isStaffMode'] ?? false,
        staffReason: json['staffReason'],
        staffNotes: json['staffNotes'],
        count: json['count'] ?? 0,
        time: json['time'] ?? 600,
        initialMinutes: json['initialMinutes'] ?? 10,
        endTime: json['endTime'],
        lastCountedMinute: json['lastCountedMinute'] ?? 0,
      );
}
