import { jest } from '@jest/globals';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { BranchService } from './branch.service';
import type { BranchRepository } from './repositories/branch.repository';
import type { Branch } from './schemas/branch.schema';

describe('BranchService', () => {
  let service: BranchService;
  let branchRepository: {
    findAllBranches: jest.Mock<(includeInactive: boolean) => Promise<Branch[]>>;
    create: jest.Mock<(data: Partial<Branch>) => Promise<Branch>>;
    findBranchInventory: jest.Mock<(branchId: string) => Promise<unknown[]>>;
    findById: jest.Mock<(id: string) => Promise<Branch | null>>;
    updateById: jest.Mock<(id: string, update: Partial<Branch>) => Promise<Branch | null>>;
    hasActiveInventory: jest.Mock<(branchId: string) => Promise<boolean>>;
    deleteById: jest.Mock<(id: string) => Promise<Branch | null>>;
  };

  const mockBranchId = new Types.ObjectId();
  const mockBranch: Branch = {
    _id: mockBranchId,
    name: 'Di Động Việt - Cầu Giấy',
    address: '123 Cầu Giấy, Hà Nội',
    phone: '0987654321',
    isActive: true,
    ghnDistrictId: 1485,
    ghnWardCode: '1A0101',
    ghnFromName: 'DDV Cầu Giấy',
    ghnFromPhone: '0987654321',
  };

  beforeEach(() => {
    branchRepository = {
      findAllBranches: jest.fn<(includeInactive: boolean) => Promise<Branch[]>>(),
      create: jest.fn<(data: Partial<Branch>) => Promise<Branch>>(),
      findBranchInventory: jest.fn<(branchId: string) => Promise<unknown[]>>(),
      findById: jest.fn<(id: string) => Promise<Branch | null>>(),
      updateById: jest.fn<(id: string, update: Partial<Branch>) => Promise<Branch | null>>(),
      hasActiveInventory: jest.fn<(branchId: string) => Promise<boolean>>(),
      deleteById: jest.fn<(id: string) => Promise<Branch | null>>(),
    };

    service = new BranchService(branchRepository as unknown as BranchRepository);
  });

  it('getAllBranches passes includeInactive flag to repository', async () => {
    branchRepository.findAllBranches.mockResolvedValue([mockBranch]);

    const result = await service.getAllBranches(false);

    expect(branchRepository.findAllBranches).toHaveBeenCalledWith(false);
    expect(result).toEqual([mockBranch]);
  });

  it('createBranch normalizes location type to Point', async () => {
    branchRepository.create.mockResolvedValue(mockBranch);

    await service.createBranch({
      name: 'Di Động Việt - Cầu Giấy',
      address: '123 Cầu Giấy, Hà Nội',
      phone: '0987654321',
      location: { coordinates: [105.8, 21.0] },
    });

    expect(branchRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Di Động Việt - Cầu Giấy',
        location: { type: 'Point', coordinates: [105.8, 21.0] },
      }),
    );
  });

  it('getBranchById throws NotFoundException when branch does not exist', async () => {
    branchRepository.findById.mockResolvedValue(null);

    await expect(service.getBranchById(mockBranchId.toString())).rejects.toThrow(NotFoundException);
  });

  it('updateBranch throws NotFoundException when branch does not exist', async () => {
    branchRepository.updateById.mockResolvedValue(null);

    await expect(
      service.updateBranch(mockBranchId.toString(), { name: 'Updated' }),
    ).rejects.toThrow(NotFoundException);
  });

  it('deleteBranch throws NotFoundException when branch does not exist', async () => {
    branchRepository.findById.mockResolvedValue(null);

    await expect(service.deleteBranch(mockBranchId.toString())).rejects.toThrow(NotFoundException);
    expect(branchRepository.hasActiveInventory).not.toHaveBeenCalled();
  });

  it('deleteBranch throws ConflictException when branch still has active inventory', async () => {
    branchRepository.findById.mockResolvedValue(mockBranch);
    branchRepository.hasActiveInventory.mockResolvedValue(true);

    await expect(service.deleteBranch(mockBranchId.toString())).rejects.toThrow(ConflictException);
    expect(branchRepository.deleteById).not.toHaveBeenCalled();
  });

  it('deleteBranch deletes branch when no active inventory exists', async () => {
    branchRepository.findById.mockResolvedValue(mockBranch);
    branchRepository.hasActiveInventory.mockResolvedValue(false);
    branchRepository.deleteById.mockResolvedValue(mockBranch);

    await service.deleteBranch(mockBranchId.toString());

    expect(branchRepository.deleteById).toHaveBeenCalledWith(mockBranchId.toString());
  });
});
