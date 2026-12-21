import { describe, expect, it } from "vitest";
import { changePasswordSchema } from "./auth.schemas";

describe("changePasswordSchema", () => {
  it("should accept valid distinct passwords", async () => {
    const valid = {
      currentPassword: "OldPass@123",
      newPassword: "NewPass@456",
      confirmPassword: "NewPass@456",
    };

    await expect(changePasswordSchema.validate(valid)).resolves.toMatchObject({
      currentPassword: "OldPass@123",
      newPassword: "NewPass@456",
      confirmPassword: "NewPass@456",
    });
  });

  it("should reject when newPassword is same as currentPassword", async () => {
    const invalid = {
      currentPassword: "SamePass@123",
      newPassword: "SamePass@123",
      confirmPassword: "SamePass@123",
    };

    await expect(changePasswordSchema.validate(invalid)).rejects.toThrow(
      "New password cannot be the same as current password",
    );
  });

  it("should reject when confirmPassword does not match newPassword", async () => {
    const invalid = {
      currentPassword: "OldPass@123",
      newPassword: "NewPass@456",
      confirmPassword: "DifferentPass@789",
    };

    await expect(changePasswordSchema.validate(invalid)).rejects.toThrow(
      "Passwords do not match",
    );
  });

  it("should reject weak newPassword", async () => {
    const invalid = {
      currentPassword: "OldPass@123",
      newPassword: "weak",
      confirmPassword: "weak",
    };

    await expect(changePasswordSchema.validate(invalid)).rejects.toThrow();
  });
});