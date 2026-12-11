// ==============================================================
/**
 * Description: Utility that formats the account related HTML email templates.
 * (1) Formats the account registration / activation confirmation template.
 * (2) Formats the account successfully registered template.
 * (3) Formats the password reset template.
 */
// ==============================================================

// General Imports
import fs from "fs";
import path from "path";

// Utils
import DateUtil from "./date.util";
import type { AssignableRole } from "../service/email.service";

// Locally the server process runs from `server/`, while on Vercel the function
// bundle runs from the repository root. Resolve the templates in both layouts.
const readTemplate = (fileName: string): string => {
    const candidates = [
        path.join(process.cwd(), "src", "html_templates", fileName),
        path.join(process.cwd(), "server", "src", "html_templates", fileName),
    ];

    const templatePath = candidates.find((candidate) => fs.existsSync(candidate));

    if (!templatePath) {
        throw new Error(`Email template not found: ${fileName}`);
    }

    return fs.readFileSync(templatePath, "utf-8");
};

export default {
    formatAccountCreationTemplate(
        recipientRole: AssignableRole,
        baseUrl: string,
        hashedToken: string,
        smtpExpirationOffset: string,
        fullName: string,
        email: string
    ) {
        // TODO: Email templates should vary per role.
        const roleHtmlTemplates: Record<AssignableRole, string> = {
            // TODO: Make it personalized. Add more details about the role.
            HQADMIN: "hqadmin-account-creation.html",

            // TODO: Copy pasted from hqadmin. Make a personalized version.
            BRANCHMANAGER: "branchmanager-account-creation.html",

            // TODO: Copy pasted from hqadmin. Make a personalized version.
            CASHIER: "cashier-account-creation.html",
        };

        // Retrieves HTML template sent in the email
        const htmlTemplate = readTemplate(roleHtmlTemplates[recipientRole]);

        // Replaces link in the HTML template
        // Formats email sent
        const confirmationLink = `${baseUrl}/verify-email?token=${hashedToken}`;
        let populatedHtml = htmlTemplate.replaceAll("${resetLink}", () => confirmationLink);

        const linkDuration = DateUtil.formatResetLinkDurationEmail(smtpExpirationOffset);
        populatedHtml = populatedHtml.replaceAll("${linkDuration}", () => linkDuration);

        populatedHtml = populatedHtml.replaceAll("${fullName}", () => fullName);
        populatedHtml = populatedHtml.replaceAll("${email}", () => email);

        return populatedHtml;
    },

    formatAccountRegisteredSuccessTemplate(fullName: string, email: string) {
        const htmlTemplate = readTemplate("account-registered-success.html");
        let populatedHtml = htmlTemplate;

        populatedHtml = populatedHtml.replaceAll("${fullName}", () => fullName);
        populatedHtml = populatedHtml.replaceAll("${email}", () => email);

        return populatedHtml;
    },

    formatPasswordResetTemplate(
        baseUrl: string,
        hashedToken: string,
        smtpExpirationOffset: string,
        fullName: string,
        email: string
    ) {
        const htmlTemplate = readTemplate("password-reset.html");

        const resetLink = `${baseUrl}/reset-password?token=${hashedToken}`;
        let populatedHtml = htmlTemplate.replaceAll("${resetLink}", () => resetLink);

        const linkDuration = DateUtil.formatResetLinkDurationEmail(smtpExpirationOffset);
        populatedHtml = populatedHtml.replaceAll("${linkDuration}", () => linkDuration);

        populatedHtml = populatedHtml.replaceAll("${fullName}", () => fullName);
        populatedHtml = populatedHtml.replaceAll("${email}", () => email);

        return populatedHtml;
    },
};
