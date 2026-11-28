import assert from "node:assert/strict";
import test from "node:test";
import { customerWhatsappLink } from "@/lib/renewal-whatsapp";

test("lien WhatsApp : numéro camerounais complété, international accepté, sinon rien", () => {
  for (const phone of ["699000000", "699 00 00 00", "+237 699000000", "00237699000000"]) {
    assert.equal(customerWhatsappLink(phone, "a b"), "https://wa.me/237699000000?text=a%20b", phone);
  }
  assert.equal(customerWhatsappLink("+49 151 23456789", "x"), "https://wa.me/4915123456789?text=x");
  for (const phone of [null, "", "12345", "0151 23456789", "abc"]) {
    assert.equal(customerWhatsappLink(phone, "x"), null, String(phone));
  }
});
