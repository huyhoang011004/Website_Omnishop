import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateBranchDto, UpdateBranchDto } from './dto/branch.dto';
import { BranchInventoryItem, BranchRepository } from './repositories/branch.repository';
import { Branch } from './schemas/branch.schema';

@Injectable()
export class BranchService {
  constructor(private readonly branchRepository: BranchRepository) {}

  async getAllBranches(includeInactive: boolean): Promise<Branch[]> {
    return this.branchRepository.findAllBranches(includeInactive);
  }

  async createBranch(dto: CreateBranchDto): Promise<Branch> {
    const payload: Partial<Branch> = {
      ...dto,
      location: dto.location
        ? {
            type: dto.location.type ?? 'Point',
            coordinates: dto.location.coordinates,
          }
        : undefined,
    };
    return this.branchRepository.create(payload);
  }

  async getBranchInventory(branchId: string): Promise<BranchInventoryItem[]> {
    return this.branchRepository.findBranchInventory(branchId);
  }

  async getBranchById(id: string): Promise<Branch> {
    const branch = await this.branchRepository.findById(id);
    if (!branch) {
      throw new NotFoundException('Không tìm thấy chi nhánh này');
    }
    return branch;
  }

  async updateBranch(id: string, dto: UpdateBranchDto): Promise<Branch> {
    const updatePayload: Partial<Branch> = {
      ...dto,
      location: dto.location
        ? {
            type: dto.location.type ?? 'Point',
            coordinates: dto.location.coordinates,
          }
        : undefined,
    };

    if (updatePayload.location === undefined) {
      delete updatePayload.location;
    }

    const updated = await this.branchRepository.updateById(id, updatePayload);
    if (!updated) {
      throw new NotFoundException('Không tìm thấy chi nhánh để cập nhật');
    }
    return updated;
  }

  async deleteBranch(id: string): Promise<void> {
    const branch = await this.branchRepository.findById(id);
    if (!branch) {
      throw new NotFoundException('Không tìm thấy chi nhánh để xóa');
    }

    const hasInventory = await this.branchRepository.hasActiveInventory(id);
    if (hasInventory) {
      throw new ConflictException(
        'Không thể xóa chi nhánh đang còn tồn kho. Vui lòng chuyển kho hoặc tắt hoạt động chi nhánh.',
      );
    }

    await this.branchRepository.deleteById(id);
  }
}
