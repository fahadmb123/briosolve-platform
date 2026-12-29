import { Varchar } from "@prisma/orm-postgres/target/codec-types";
import { db } from "../../../../shared/database/client";
import { User } from "../../domain/entities/user.entity";
import { IUserRepository, GetUsersWithRoleInput } from "../../domain/repositories/IUserRepository";
import { UserMapper } from "../../application/mappers/user.mapper";
import { UpdateUserRepositoryInput } from "../../application/dtos/request/user/update-user-repository.dto";
import { USER_ROLES } from "../../../../shared/constants/domain";
import { INFRASTRUCTURE_CONSTANTS } from "../../../../shared/constants/infrastructure";


type UserStatus = "ACTIVE" | "INACTIVE" | "BLOCKED";
export class UserRepository implements IUserRepository{
    async getUsersWithRole(input: GetUsersWithRoleInput): Promise<{ users: User[], total: number }> {
        const { role, page, search, limit, filter } = input;
        const skip = (page - 1) * limit;

        let query = db.orm.public.users.where({ role });

        if (role === USER_ROLES.PROVIDER) {
            query = query.include(INFRASTRUCTURE_CONSTANTS.USER_MANAGEMENT.PROVIDER_PROFILE, (p) => p.include(INFRASTRUCTURE_CONSTANTS.USER_MANAGEMENT.SERVICES, (s) => s.include(INFRASTRUCTURE_CONSTANTS.USER_MANAGEMENT.SERVICE))).include(INFRASTRUCTURE_CONSTANTS.USER_MANAGEMENT.CURRENT_ADDRESS);
        } else if (role === USER_ROLES.CUSTOMER) {
            query = query.include(INFRASTRUCTURE_CONSTANTS.USER_MANAGEMENT.CUSTOMER_PROFILE).include(INFRASTRUCTURE_CONSTANTS.USER_MANAGEMENT.CURRENT_ADDRESS);
        }

        if (search) {
            query = query.where((user) => user.email.ilike(`${search}%`));
        }
        if (filter) {
            query = query.where((user) => user.status.eq(filter as UserStatus));
        }

        const users = await query
            .orderBy((user) => user.updated_at.desc())
            .offset(skip)
            .limit(limit)
            .all();

        const total = await query.aggregate((agg) => ({ total: agg.count() }));
        return {
            users: users.map(user => UserMapper.toDomain(user)),
            total: total.total
        };
    }

    async findByEmail(email: string): Promise<User | null> {
        const user = await db.orm.public.users.where({email:email as Varchar<255>}).first()
        if (!user) return null
        return UserMapper.toDomain(user)
    }
    

    async findById(id:string):Promise<User | null>{
        const data = await db.orm.public.users.where({id}).include(INFRASTRUCTURE_CONSTANTS.USER_MANAGEMENT.CURRENT_ADDRESS).first()
        if (!data) return null
      
        return UserMapper.toDomain(data)
    }
    async updateStatus(id:string,status:string):Promise<void>{
        await db.orm.public.users.where({id}).update({status:status as UserStatus})
    }
    async update(id:string,data:UpdateUserRepositoryInput):Promise<User>{
        await db.orm.public.users.where({id: id as Varchar<255>}).update(data as never)
        const updatedUser = await this.findById(id)
        if (!updatedUser) throw new Error(INFRASTRUCTURE_CONSTANTS.USER_MANAGEMENT.USER_NOT_FOUND_AFTER_UPDATE)
        return updatedUser
    }

    async getActiveProviders(): Promise<User[]> {
        const users = await db.orm.public.users
            .where({ role: USER_ROLES.PROVIDER, status: INFRASTRUCTURE_CONSTANTS.USER_MANAGEMENT.ACTIVE })
            .include(INFRASTRUCTURE_CONSTANTS.USER_MANAGEMENT.PROVIDER_PROFILE, (p) => p.include(INFRASTRUCTURE_CONSTANTS.USER_MANAGEMENT.SERVICES, (s) => s.include(INFRASTRUCTURE_CONSTANTS.USER_MANAGEMENT.SERVICE)))
            .include(INFRASTRUCTURE_CONSTANTS.USER_MANAGEMENT.CURRENT_ADDRESS)
            .all();

        return users
            .map(user => UserMapper.toDomain(user));
    }

    async getAllActiveUsers(): Promise<User[]> {
        const users = await db.orm.public.users
            .where({ status: INFRASTRUCTURE_CONSTANTS.USER_MANAGEMENT.ACTIVE })
            .all();

        return users.map(user => UserMapper.toDomain(user));
    }
}