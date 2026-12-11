// General Imports
import { Form, Outlet, useLoaderData } from "react-router";
import { Card } from "../../components/Card";
import { Text } from "../../components/Text";
import { Button } from "../../components/Button";
import Table from "../../components/Table";
import { PageHeader } from "../../components/PageHeader";
import { EditDeleteButtons, PrimarySecondaryText } from "../../components/partials/TablePartials";
import { useFormSearchParams } from "../../hooks/useFormSearchParams";
import useNavigatePage from "../../hooks/useNavigatePage";
import { NumberFormat } from "../../utils/chartConfigs";
import { ROUTES } from "../../routes/Routes";
import { TableFilterBar } from "../../components/TableFilterBar";

// BuyBuyIn Shared Imports
import type { CatalogueProduct } from "@buybuyin/shared/schema/product";

// API Services
import type { CataloguePageData } from "../../api/supplierService";

// Material UI Icons
import type { MaterialIcon } from "../../types/common";
import AddIcon from "@mui/icons-material/Add";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import CategoryOutlinedIcon from "@mui/icons-material/CategoryOutlined";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";

interface StatCardProps {
    icon: MaterialIcon;
    title: string;
    value: string;
    subtitle: string;
}

function CatalogueStatCard({ icon, title, value, subtitle }: StatCardProps) {
    return (
        <Card className="grow" isGlass={false} interactive>
            <Card.Body className="flex flex-col gap-1">
                <Text
                    size="normal"
                    weight="extraBold"
                    variant="crimson"
                    svg={{ icon, size: "normal", variant: "crimson", position: "left", gap: "small" }}
                >
                    {title}
                </Text>
                <Text size="large" weight="extraBold" variant="crimson">
                    {value}
                </Text>
                <Text size="description" variant="slate-light">
                    {subtitle}
                </Text>
            </Card.Body>
        </Card>
    );
}

function ProductRowActions({ id }: { id: string }) {
    const navigate = useNavigatePage();

    const handleEdit = (itemId: string | number) => () => {
        navigate(ROUTES.HQ_ADMIN.catalogueProductEdit(String(itemId)), true);
    };
    const handleDelete = (itemId: string | number) => () => {
        navigate(ROUTES.HQ_ADMIN.catalogueProductDelete(String(itemId)), true);
    };

    return <EditDeleteButtons id={id} handleEdit={handleEdit} handleDelete={handleDelete} />;
}

function renderCatalogueRow(product: CatalogueProduct) {
    return (
        <Table.Row key={product.id}>
            <Table.Data wrapWords>
                <PrimarySecondaryText primary={product.productName} secondary={product.category?.categoryName ?? "—"} />
            </Table.Data>
            <Table.Data text={NumberFormat(product.basePrice, "₱")} />
            <Table.Data text={NumberFormat(product.shelfPrice, "₱")} />
            <Table.Data text={product.supplier?.supplierName ?? "—"} wrapWords />
            <Table.Data>
                <ProductRowActions id={String(product.id)} />
            </Table.Data>
        </Table.Row>
    );
}

// Main page
export function HQ_Catalogue() {
    const { products, summary, suppliers, categories } = useLoaderData<CataloguePageData>();
    const { values, handleChange } = useFormSearchParams({ search: "" }, { debounceMs: 300 });
    const navigate = useNavigatePage();

    const search = values.search.trim().toLowerCase();
    const filteredProducts = !search
        ? products
        : products.filter(
              (product) =>
                  product.productName.toLowerCase().includes(search) ||
                  (product.category?.categoryName.toLowerCase().includes(search) ?? false) ||
                  (product.supplier?.supplierName.toLowerCase().includes(search) ?? false)
          );
    const filteredSuppliers = !search
        ? suppliers
        : suppliers.filter((supplier) => supplier.supplierName.toLowerCase().includes(search));
    const filteredCategories = !search
        ? categories
        : categories.filter((category) => category.categoryName.toLowerCase().includes(search));

    const handleAddSupplier = () => navigate(ROUTES.HQ_ADMIN.supplierAdd, true);
    const handleEditSupplier = (id: string | number) => () => navigate(ROUTES.HQ_ADMIN.supplierEdit(String(id)), true);
    const handleDeleteSupplier = (id: string | number) => () =>
        navigate(ROUTES.HQ_ADMIN.supplierDelete(String(id)), true);

    const handleAddCategory = () => navigate(ROUTES.HQ_ADMIN.categoryAdd, true);
    const handleEditCategory = (id: string | number) => () => navigate(ROUTES.HQ_ADMIN.categoryEdit(String(id)), true);
    const handleDeleteCategory = (id: string | number) => () =>
        navigate(ROUTES.HQ_ADMIN.categoryDelete(String(id)), true);

    const handleAddProduct = () => {
        navigate(ROUTES.HQ_ADMIN.catalogueProductAdd, true);
    };

    return (
        <Card className="w-full">
            <Card.Body className="ui-stagger flex flex-col gap-8 py-6 px-10">
                <PageHeader
                    headerText="Catalogue"
                    descriptionText="Define the products your branches can sell."
                />

                {/* TABLE FILTER */}
                <Form onChange={handleChange}>
                    <TableFilterBar
                        isComplex={false}
                        searchName="search"
                        searchDefaultValue={values.search}
                        searchPlaceholder="Search products, category & suppliers..."
                        actions={
                            <Button type="button" leftIcon={AddIcon} onClick={handleAddProduct}>
                                Add Product
                            </Button>
                        }
                    />
                </Form>

                {/* Stat Cards */}
                <div className="flex flex-wrap gap-5">
                    <CatalogueStatCard
                        icon={Inventory2OutlinedIcon}
                        title="Total Products"
                        value={summary.totalProducts.toLocaleString()}
                        subtitle={`Across ${summary.totalCategories} categories`}
                    />
                    <CatalogueStatCard
                        icon={CategoryOutlinedIcon}
                        title="Categories"
                        value={summary.totalCategories.toLocaleString()}
                        subtitle="Product groupings"
                    />
                    <CatalogueStatCard
                        icon={LocalShippingOutlinedIcon}
                        title="Suppliers"
                        value={summary.totalSuppliers.toLocaleString()}
                        subtitle="Partnered suppliers"
                    />
                    <CatalogueStatCard
                        icon={PaymentsOutlinedIcon}
                        title="Average Shelf Price"
                        value={NumberFormat(summary.averageShelfPrice, "₱")}
                        subtitle="Average across catalogue"
                    />
                </div>

                {/* Catalogue Table */}
                <Card isGlass={false}>
                    <Card.Header bordered>                        <Text variant="crimson" size="bigger" weight="extraBold">
                            Products
                        </Text>
                    </Card.Header>
                    <Card.Body removePadding>
                        <Table
                            bordered={false}
                            shadow={false}
                            rounded={false}
                            pagination={{
                                bgVariant: "cream-muted",
                                borderVariant: "brown",
                                borderedTop: true,
                                maxItems: 10,
                                textSize: "description",
                                textVariant: "crimson",
                                textWeight: "medium",
                            }}
                            pageKey="catalogue_page"
                        >
                            <Table.Row borderedBottom>
                                <Table.Header text="Product" />
                                <Table.Header text="Base Price" />
                                <Table.Header text="Shelf Price" />
                                <Table.Header text="Supplier" />
                                <Table.Header text="Actions" />
                            </Table.Row>
                            {filteredProducts.map(renderCatalogueRow)}
                        </Table>
                    </Card.Body>
                </Card>

                {/* Suppliers Table */}
                <Card isGlass={false}>
                    <Card.Header
                        toggleRightButton
                        rightButton={
                            <Button leftIcon={AddIcon} onClick={handleAddSupplier} size="medium">
                                Add Supplier
                            </Button>
                        }
                        bordered
                    >
                        <Text variant="crimson" size="bigger" weight="extraBold">
                            Suppliers
                        </Text>
                    </Card.Header>
                    <Card.Body removePadding>
                        <Table
                            bordered={false}
                            shadow={false}
                            rounded={false}
                            pagination={{
                                bgVariant: "cream-muted",
                                borderVariant: "brown",
                                borderedTop: true,
                                maxItems: 5,
                                textSize: "description",
                                textVariant: "crimson",
                                textWeight: "medium",
                            }}
                            pageKey="suppliers_page"
                        >
                            <Table.Row borderedBottom>
                                <Table.Header text="Supplier" />
                                <Table.Header text="Contact Person" />
                                <Table.Header text="Contact Information" />
                                <Table.Header text="Address" />
                                <Table.Header text="Actions" />
                            </Table.Row>
                            {filteredSuppliers.map((supplier) => (
                                <Table.Row key={supplier.id}>
                                    <Table.Data text={supplier.supplierName} wrapWords />
                                    <Table.Data text={supplier.contactPerson} wrapWords />
                                    <Table.Data wrapWords>
                                        <PrimarySecondaryText
                                            primary={supplier.contactNumber}
                                            secondary={supplier.email}
                                        />
                                    </Table.Data>
                                    <Table.Data text={supplier.address} wrapWords />
                                    <Table.Data>
                                        <EditDeleteButtons
                                            id={supplier.id}
                                            handleEdit={handleEditSupplier}
                                            handleDelete={handleDeleteSupplier}
                                        />
                                    </Table.Data>
                                </Table.Row>
                            ))}
                        </Table>
                    </Card.Body>
                </Card>

                {/* Categories Table */}
                <Card isGlass={false}>
                    <Card.Header
                        toggleRightButton
                        rightButton={
                            <Button leftIcon={AddIcon} onClick={handleAddCategory} size="medium">
                                Add Category
                            </Button>
                        }
                        bordered
                    >
                        <Text variant="crimson" size="bigger" weight="extraBold">
                            Categories
                        </Text>
                    </Card.Header>
                    <Card.Body removePadding>
                        <Table
                            bordered={false}
                            shadow={false}
                            rounded={false}
                            pagination={{
                                bgVariant: "cream-muted",
                                borderVariant: "brown",
                                borderedTop: true,
                                maxItems: 5,
                                textSize: "description",
                                textVariant: "crimson",
                                textWeight: "medium",
                            }}
                            pageKey="categories_page"
                        >
                            <Table.Row borderedBottom>
                                <Table.Header text="Category" />
                                <Table.Header text="Products" />
                                <Table.Header text="Actions" />
                            </Table.Row>
                            {filteredCategories.map((category) => (
                                <Table.Row key={category.id}>
                                    <Table.Data text={category.categoryName} wrapWords />
                                    <Table.Data text={(category.productCount ?? 0).toLocaleString()} />
                                    <Table.Data>
                                        <EditDeleteButtons
                                            id={category.id}
                                            handleEdit={handleEditCategory}
                                            handleDelete={handleDeleteCategory}
                                        />
                                    </Table.Data>
                                </Table.Row>
                            ))}
                        </Table>
                    </Card.Body>
                </Card>
            </Card.Body>

            {
                // Displays all global and page popups
                <Outlet />
            }
        </Card>
    );
}

export default HQ_Catalogue;
