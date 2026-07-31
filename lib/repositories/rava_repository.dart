import '../models/game_device.dart';
import '../models/branch_info.dart';

abstract class RavaRepository {
  Future<List<BranchInfo>> getBranches();
  Future<void> saveBranches(List<BranchInfo> branches);
  Future<List<GameDevice>> getGamesForBranch(String branchId);
  Future<void> saveGamesForBranch(String branchId, List<GameDevice> games);
}

class LocalRavaRepository implements RavaRepository {
  @override
  Future<List<BranchInfo>> getBranches() async {
    return [
      BranchInfo(
        id: 'branch_1',
        name: 'فرع مدينة نصر',
        accessCode: '1010',
        chatId: '',
        telegramToken: '',
        price: 120,
        standardMinutes: 10,
        manualAdjustment: 0,
      ),
    ];
  }

  @override
  Future<void> saveBranches(List<BranchInfo> branches) async {}

  @override
  Future<List<GameDevice>> getGamesForBranch(String branchId) async {
    return [];
  }

  @override
  Future<void> saveGamesForBranch(String branchId, List<GameDevice> games) async {}
}
