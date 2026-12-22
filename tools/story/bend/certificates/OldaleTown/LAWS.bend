import Base
import ./Model.bend as Model

law cell_0:
  {Model.cell(10, 19, 20, 20, 12761, 0, False{}) == True{} : Bool}

law cell_1:
  {Model.cell(9, 19, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_1:
  {Model.adjacent(10, 19, 9, 19) == True{} : Bool}

law cell_2:
  {Model.cell(8, 19, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_2:
  {Model.adjacent(9, 19, 8, 19) == True{} : Bool}

law cell_3:
  {Model.cell(7, 19, 20, 20, 12920, 0, False{}) == True{} : Bool}

law step_3:
  {Model.adjacent(8, 19, 7, 19) == True{} : Bool}

law cell_4:
  {Model.cell(6, 19, 20, 20, 12750, 0, False{}) == True{} : Bool}

law step_4:
  {Model.adjacent(7, 19, 6, 19) == True{} : Bool}

law cell_5:
  {Model.cell(6, 18, 20, 20, 12769, 0, False{}) == True{} : Bool}

law step_5:
  {Model.adjacent(6, 19, 6, 18) == True{} : Bool}

law cell_6:
  {Model.cell(6, 17, 20, 20, 12753, 0, False{}) == True{} : Bool}

law step_6:
  {Model.adjacent(6, 18, 6, 17) == True{} : Bool}
