// Components
import { Text } from "../components/Text";

export function PageHeader({ headerText, descriptionText }: { headerText: string; descriptionText?: string }) {
    return (
        <div className="space-y-1 ui-animate-fade-up">
            <Text size="large" variant="crimson" weight="extraBold">
                {headerText}
            </Text>
            {descriptionText && (
                <Text size="big" variant="brown" weight="light" className="leading-snug">
                    {descriptionText}
                </Text>
            )}
        </div>
    );
}
