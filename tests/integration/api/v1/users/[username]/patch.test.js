import orquestrador from "../../orquestrador";
import { version as uuidVersion } from "uuid";
import user from "models/user";
import password from "models/password";

beforeAll(async () => {
  await orquestrador.waitForAllServices();
  await orquestrador.clearDatabase();
  await orquestrador.runPendingMigrations();
});

describe("PATCH /api/v1/users/[username]", () => {
  describe("Anonymous user", () => {
    test("With nonexistent 'username'", async () => {
      const response = await fetch(
        "http://localhost:3000/api/v1/users/NaoExistente",
        {
          method: "PATCH",
        },
      );
      expect(response.status).toBe(404);

      const responseBody = await response.json();
      expect(responseBody).toEqual({
        name: "NotFoundError",
        message: "O username informado não foi encontrado no sistema.",
        action: "Verifique se o username está digitado corretamente.",
        status_code: 404,
      });
    });
    test("With duplicated 'username'", async () => {
      await orquestrador.createUser({
        username: "user1",
      });

      await orquestrador.createUser({
        username: "user2",
      });

      const response = await fetch("http://localhost:3000/api/v1/users/user2", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: "user1",
        }),
      });
      expect(response.status).toBe(400);
      const responseBody2 = await response.json();
      expect(responseBody2).toEqual({
        name: "ValidationError",
        message: "O username informado já está sendo utilizado.",
        action: "Utilize outro username para realziar esta operação.",
        status_code: 400,
      });
    });
    test("With duplicated 'email'", async () => {
      await orquestrador.createUser({
        email: "email1@gmail.com",
      });

      const createdUser2 = await orquestrador.createUser({
        email: "email2@gmail.com",
      });

      const response = await fetch(
        `http://localhost:3000/api/v1/users/${createdUser2.username}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: "email1@gmail.com",
          }),
        },
      );
      expect(response.status).toBe(400);
      const responseBody2 = await response.json();
      expect(responseBody2).toEqual({
        name: "ValidationError",
        message: "O email informado já está sendo utilizado.",
        action: "Utilize outro email para realziar esta operação.",
        status_code: 400,
      });
    });

    test("With unique 'username'", async () => {
      const uniqueUser1 = await orquestrador.createUser({
        username: "uniqueUser1",
      });

      const response = await fetch(
        "http://localhost:3000/api/v1/users/uniqueUser1",
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            username: "uniqueUser2",
          }),
        },
      );
      expect(response.status).toBe(200);
      const responseBody = await response.json();
      expect(responseBody).toEqual({
        id: responseBody.id,
        username: "uniqueUser2",
        email: uniqueUser1.email,
        password: responseBody.password,
        created_at: responseBody.created_at,
        updated_at: responseBody.updated_at,
      });
      expect(uuidVersion(responseBody.id)).toBe(4);
      expect(new Date(responseBody.created_at).toString()).not.toBeNaN();
      expect(new Date(responseBody.updated_at).toString()).not.toBeNaN();
      expect(responseBody.created_at < responseBody.updated_at).toBe(true);
      console.log("Updated user:", responseBody);
    });

    test("With unique 'email'", async () => {
      const uniqueUser1 = await orquestrador.createUser({
        email: "uniqueEmail1@gmail.com",
      });

      const response = await fetch(
        `http://localhost:3000/api/v1/users/${uniqueUser1.username}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: "uniqueEmail2@gmail.com",
          }),
        },
      );

      expect(response.status).toBe(200);
      const responseBody = await response.json();
      expect(responseBody).toEqual({
        id: responseBody.id,
        username: uniqueUser1.username,
        email: "uniqueEmail2@gmail.com",
        password: responseBody.password,
        created_at: responseBody.created_at,
        updated_at: responseBody.updated_at,
      });
      expect(uuidVersion(responseBody.id)).toBe(4);
      expect(new Date(responseBody.created_at).toString()).not.toBeNaN();
      expect(new Date(responseBody.updated_at).toString()).not.toBeNaN();
      expect(responseBody.created_at < responseBody.updated_at).toBe(true);
    });

    test("With new 'password'", async () => {
      const uniqueUser1 = await orquestrador.createUser({
        password: "newPassword1",
      });

      const response = await fetch(
        `http://localhost:3000/api/v1/users/${uniqueUser1.username}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            password: "newPassword2",
          }),
        },
      );
      expect(response.status).toBe(200);
      const responseBody = await response.json();
      const userInDatabase = await user.findOneByUsername(uniqueUser1.username);

      const correctPasswordMatch = await password.compare(
        "newPassword2",
        userInDatabase.password,
      );
      expect(correctPasswordMatch).toBe(true);

      const incorrectPasswordMatch = await password.compare(
        "newPassword1",
        userInDatabase.password,
      );
      expect(incorrectPasswordMatch).toBe(false);
      expect(uuidVersion(responseBody.id)).toBe(4);
      expect(new Date(responseBody.created_at).toString()).not.toBeNaN();
      expect(new Date(responseBody.updated_at).toString()).not.toBeNaN();
      expect(responseBody.created_at < responseBody.updated_at).toBe(true);
    });
  });
});
